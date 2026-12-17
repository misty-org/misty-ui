// Adapted from Orca components/editor/csv/editing/clipboard/useCsvClipboard.
// MIT, Copyright (c) 2026 Lovecast Inc. See NOTICE.
import { useLayoutEffect, useRef, type ClipboardEvent } from "react";
import type { CsvCellSelection } from "./csv_cell_selection";
import type { CsvTextDocument, CsvTableMutation } from "./csv_text_document";
import { copyCsvSelection, pasteCsvSelection } from "./csv_cell_clipboard";
import { CsvPreviewError } from "./csv_preview_error";

export function useCsvClipboard(
  document: CsvTextDocument | null,
  inspectionRows: number[] | null,
  selection: CsvCellSelection | null,
  ownerId: string,
  source: string,
  enabled: boolean,
  apply: (mutation: CsvTableMutation) => boolean,
  fail: (reason: unknown) => void,
) {
  const stamp = useRef<object | null>(null);
  useLayoutEffect(() => {
    stamp.current = {};
    return () => {
      stamp.current = null;
    };
  }, [
    document,
    inspectionRows,
    source,
    enabled,
    selection?.anchor.row,
    selection?.anchor.column,
    selection?.focus.row,
    selection?.focus.column,
  ]);
  const pasteText = (text: string) => {
    if (!document || !selection || !enabled) return;
    try {
      const edits = pasteCsvSelection(
        text,
        selection,
        document.rows,
        document.columnCount,
        inspectionRows,
      );
      apply({ kind: "cells", edits });
    } catch (reason) {
      fail(reason);
    }
  };
  const paste = async (requireFocus = false) => {
    if (!document || !selection || !enabled) return;
    const start = stamp.current;
    try {
      const text = await navigator.clipboard.readText();
      if (
        !stamp.current ||
        (requireFocus &&
          globalThis.document.activeElement?.getAttribute("data-csv-owner") !==
            ownerId)
      )
        return;
      if (stamp.current !== start)
        return fail(new CsvPreviewError("paste-conflict"));
      // An image or file-only clipboard also yields an empty string. It must
      // never be interpreted as a request to clear the selected rectangle.
      if (text !== "") pasteText(text);
    } catch (reason) {
      if (stamp.current === start) fail(reason);
    }
  };
  const copy = async () => {
    if (!document || !selection || !enabled) return;
    const start = stamp.current;
    try {
      await navigator.clipboard.writeText(
        copyCsvSelection(selection, document.rows, inspectionRows),
      );
    } catch (reason) {
      if (stamp.current === start) fail(reason);
    }
  };
  const copyEvent = (event: ClipboardEvent<HTMLDivElement>) => {
    if (
      !document ||
      !selection ||
      !enabled ||
      event.target !== event.currentTarget
    )
      return;
    event.preventDefault();
    try {
      event.clipboardData.setData(
        "text/plain",
        copyCsvSelection(selection, document.rows, inspectionRows),
      );
    } catch (reason) {
      fail(reason);
    }
  };
  const pasteEvent = (event: ClipboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    event.preventDefault();
    if (event.clipboardData.types.includes("text/plain")) {
      const text = event.clipboardData.getData("text/plain");
      if (text !== "") pasteText(text);
    }
  };
  return { copy, paste, copyEvent, pasteEvent, clear: () => pasteText("") };
}
