// Adapted from Orca components/editor/csv/editing/{useCsvTableEditor,useCsvPendingCell}.
// MIT, Copyright (c) 2026 Lovecast Inc. See NOTICE.
import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { csvGridKeyDown } from "./csv_grid_keyboard";
import type { CsvGridInteraction } from "./csv_grid_interaction";
import {
  csvSelectionBounds,
  moveCsvSelection,
  remapCsvSelectionAfterColumnMove,
  type CsvCellSelection,
  type CsvCellPosition,
} from "./csv_cell_selection";
import { useCsvClipboard } from "./use_csv_clipboard";
import {
  csvSourceRow,
  csvInspectionRows,
  type CsvInspectionSort,
} from "./csv_inspection";
import {
  mutateCsvTextDocument,
  parseCsvTextDocument,
  type CsvTextDocument,
  type CsvTableMutation,
} from "./csv_text_document";
import { CsvPreviewError } from "./csv_preview_error";
import { CSV_PAGED_PREVIEW_BYTES } from "./csv_file_limits";
import { measureUtf8ByteLength } from "./utf8_byte_limits";

interface Session {
  position: CsvCellPosition;
  sourceRow: number;
  original: CsvTextDocument;
  accepted: string;
  value: string;
}

function message(reason: unknown) {
  return reason instanceof CsvPreviewError
    ? reason.message
    : "Couldn’t access the clipboard. Try the copy or paste shortcut.";
}

function readDocument(source: string, delimiter: string) {
  try {
    if (source.includes("\0")) throw new CsvPreviewError("binary-data");
    if (measureUtf8ByteLength(source).byteLength >= CSV_PAGED_PREVIEW_BYTES)
      throw new CsvPreviewError("table-edit-budget");
    return { document: parseCsvTextDocument(source, delimiter) };
  } catch (reason) {
    return { document: null, error: message(reason) };
  }
}

export function useCsvEditor({
  content,
  delimiter,
  filter,
  sort,
  active,
  onChange,
  onSave,
  onMutation,
}: {
  content: string;
  delimiter: string;
  filter: string;
  sort: CsvInspectionSort | null;
  active: boolean;
  onChange(source: string): boolean;
  onSave?(): Promise<void>;
  onMutation(mutation: CsvTableMutation, columns: number): void;
}) {
  const ownerId = useId();
  const [selected, setSelected] = useState<CsvCellSelection | null>(null);
  const [editing, setEditing] = useState<Session>();
  const [focusVersion, setFocusVersion] = useState(0);
  const [error, setError] = useState<string>();
  const busy = useRef(false);
  const fail = (cause: unknown) => setError(message(cause));
  const session =
    editing?.accepted === content && editing.original.delimiter === delimiter
      ? editing
      : undefined;
  const frozen = session?.original;
  // The active cell belongs to this source row even if its new value would
  // move it out of a sorted or filtered view. Recompute on commit.
  const parsed = useMemo(
    () =>
      frozen
        ? { document: frozen, error: undefined }
        : readDocument(content, delimiter),
    [content, delimiter, frozen],
  );
  const { document } = parsed;
  const lines = document?.rows;
  const columns = document?.columnCount ?? 0;
  const validSort = sort && sort.column < columns ? sort : null;
  const inspectionRows = useMemo(
    () => csvInspectionRows(lines ?? [], filter, validSort),
    [lines, filter, validSort],
  );
  const count = inspectionRows?.length ?? Math.max(0, (lines?.length ?? 0) - 1);
  const clamp = (point: CsvCellPosition) => ({
    row: Math.min(point.row, count),
    column: Math.min(point.column, Math.max(0, columns - 1)),
  });
  const selection =
    selected && columns
      ? { anchor: clamp(selected.anchor), focus: clamp(selected.focus) }
      : null;
  useLayoutEffect(() => {
    if (editing && (!session || !active)) {
      setEditing(undefined);
      if (!session) setError(new CsvPreviewError("edit-conflict").message);
    }
  }, [editing, session, active]);
  const publish = (next: string) => {
    if (!active || (next !== content && !onChange(next)))
      throw new CsvPreviewError("edit-conflict");
    setError(undefined);
  };
  const commit = () => {
    setEditing(undefined);
    return true;
  };
  const reset = () => {
    commit();
    setSelected(null);
    setError(undefined);
  };
  const apply = (mutation: CsvTableMutation) => {
    if (!document || !active || session) return false;
    try {
      const next = mutateCsvTextDocument(document, mutation);
      publish(next);
      if (next !== content) onMutation(mutation, columns);
      if (mutation.kind === "move-column") {
        setSelected((previous) =>
          remapCsvSelectionAfterColumnMove(
            previous,
            mutation.from,
            mutation.to,
          ),
        );
      } else if (mutation.kind !== "cells") setSelected(null);
      return true;
    } catch (cause) {
      fail(cause);
      return false;
    }
  };
  const select = (row: number, column: number, extend: boolean) => {
    if (!columns) return false;
    commit();
    setSelected((previous) => moveCsvSelection(previous, row, column, extend));
    setFocusVersion((value) => value + 1);
    return true;
  };
  const edit = (row: number, column: number) => {
    if (!document || !active || session || !columns) return;
    const sourceRow = csvSourceRow(row, inspectionRows);
    if (!document.rows[sourceRow]) return;
    setError(undefined);
    setSelected(moveCsvSelection(null, row, column, false));
    setEditing({
      position: { row, column },
      sourceRow,
      original: document,
      accepted: content,
      value: document.rows[sourceRow]?.[column] ?? "",
    });
  };
  const change = (value: string) => {
    if (!session || !active) return;
    const { sourceRow, position, original } = session;
    try {
      if (value.includes("\0")) throw new CsvPreviewError("binary-data");
      const initial = original.rows[sourceRow]?.[position.column] ?? "";
      const normalized = initial.replace(/\r\n?/g, "\n");
      const matched = initial.match(/\r\n|\n|\r/)?.[0] ?? original.lineEnding;
      const next =
        normalized === value
          ? original.source
          : mutateCsvTextDocument(original, {
              kind: "cells",
              edits: [
                {
                  row: sourceRow,
                  column: position.column,
                  value: value.replace(/\r\n?|\n/g, matched),
                },
              ],
            });
      // Keep every valid keystroke in the shared dirty-file guard. Switching
      // tabs or closing the grid must not orphan an uncommitted cell.
      publish(next);
      setEditing({ ...session, value, accepted: next });
      if (next !== content) onMutation({ kind: "cells", edits: [] }, columns);
    } catch (cause) {
      fail(cause);
    }
  };
  const cancel = () => {
    if (session) {
      try {
        publish(session.original.source);
      } catch (cause) {
        fail(cause);
      }
      setEditing(undefined);
    } else reset();
  };
  const save = async () => {
    if (!onSave || busy.current || !active || !document) return;
    commit();
    busy.current = true;
    try {
      await onSave();
    } catch {
      fail(new CsvPreviewError("save-failed"));
    } finally {
      busy.current = false;
    }
  };
  const clipboard = useCsvClipboard(
    document,
    inspectionRows,
    selection,
    ownerId,
    content,
    active && !session,
    apply,
    fail,
  );
  const interaction: CsvGridInteraction = {
    selection,
    editing: session ?? null,
    focusVersion,
    ownerId,
    select,
    edit,
    change,
    commit,
    cancel,
    advance(row, column, tab, back) {
      if (!tab) row = Math.min(count, row + 1);
      else {
        column += back ? -1 : 1;
        if (column < 0) {
          column = columns - 1;
          row = Math.max(0, row - 1);
        }
        if (column >= columns) {
          column = 0;
          row = Math.min(count, row + 1);
        }
      }
      select(row, column, false);
    },
    save: () => void save(),
    keyDown: (event) =>
      csvGridKeyDown(event, {
        selection,
        columns,
        count,
        copy: clipboard.copy,
        paste: () => clipboard.paste(true),
        save,
        edit,
        clear: clipboard.clear,
        cancel,
        select,
        selectAll: setSelected,
      }),
    copy: clipboard.copyEvent,
    paste: clipboard.pasteEvent,
  };
  const selectedRows = () => {
    if (!selection) return [];
    const { firstRow, lastRow } = csvSelectionBounds(selection);
    return Array.from({ length: lastRow - firstRow + 1 }, (_, i) =>
      csvSourceRow(firstRow + i, inspectionRows),
    );
  };
  return {
    document,
    inspectionRows,
    count,
    columns,
    error: parsed.error ?? error,
    interaction,
    selection,
    selectedRows,
    apply,
    edit,
    save,
    reset,
    ...clipboard,
  };
}
