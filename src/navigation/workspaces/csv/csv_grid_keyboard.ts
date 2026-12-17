// Ported from Orca components/editor/csv/editing/csv-grid-keyboard.ts.
// MIT, Copyright (c) 2026 Lovecast Inc. See NOTICE.
import type { KeyboardEvent } from "react";
import type { CsvCellSelection } from "./csv_cell_selection";

export function csvSaveShortcut(event: KeyboardEvent) {
  return (
    !event.altKey &&
    !event.shiftKey &&
    event.metaKey !== event.ctrlKey &&
    (event.key.toLowerCase() === "s" || event.code === "KeyS")
  );
}

export function csvGridKeyDown(
  event: KeyboardEvent<HTMLDivElement>,
  {
    selection,
    columns,
    count,
    copy,
    paste,
    save,
    edit,
    clear,
    cancel,
    select,
    selectAll,
  }: {
    selection: CsvCellSelection | null;
    columns: number;
    count: number;
    copy: () => Promise<void>;
    paste: () => Promise<void>;
    save: () => Promise<void>;
    edit: (row: number, column: number) => void;
    clear: () => void;
    cancel: () => void;
    select: (row: number, column: number, extend: boolean) => boolean;
    selectAll: (selection: CsvCellSelection) => void;
  },
): void {
  if (
    event.target !== event.currentTarget ||
    event.nativeEvent.isComposing ||
    event.defaultPrevented
  ) {
    return;
  }
  if (csvSaveShortcut(event)) {
    event.preventDefault();
    if (!event.repeat) {
      void save();
    }
    return;
  }
  const modifier = event.metaKey !== event.ctrlKey;
  const key =
    modifier && !event.altKey && !event.shiftKey
      ? /^Key[ACV]$/.test(event.code)
        ? event.code.slice(-1)
        : event.key.toUpperCase()
      : null;
  if (key === "C" || key === "V" || key === "A") {
    // Let the browser's native paste event deliver clipboardData when programmatic read is unavailable.
    if (
      (key === "V" && !navigator.clipboard?.readText) ||
      (key === "C" && !navigator.clipboard?.writeText)
    ) {
      return;
    }
    event.preventDefault();
    if (key === "C") {
      void copy();
    }
    if (key === "V") {
      void paste();
    }
    if (key === "A" && columns) {
      selectAll({
        anchor: { row: 0, column: 0 },
        focus: { row: count, column: columns - 1 },
      });
    }
    return;
  }
  const active = selection?.focus ?? { row: 0, column: 0 };
  // Let keyboard users tab out at either boundary. Modified Tab belongs
  // to pane navigation, not to spreadsheet selection.
  if (
    event.key === "Tab" &&
    (modifier ||
      event.altKey ||
      !selection ||
      (event.shiftKey
        ? active.row === 0 && active.column === 0
        : active.row === count && active.column === columns - 1))
  )
    return;
  if (event.key === "Enter" || event.key === "F2") {
    event.preventDefault();
    edit(active.row, active.column);
  } else if (event.key === "Delete" || event.key === "Backspace") {
    event.preventDefault();
    clear();
  } else if (event.key === "Escape") {
    cancel();
  } else if (
    [
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "Home",
      "End",
      "Tab",
    ].includes(event.key)
  ) {
    event.preventDefault();
    let row = active.row;
    let column = active.column;
    if (event.key === "ArrowUp") {
      row -= 1;
    }
    if (event.key === "ArrowDown") {
      row += 1;
    }
    if (event.key === "ArrowLeft") {
      column -= 1;
    }
    if (event.key === "ArrowRight") {
      column += 1;
    }
    if (event.key === "Home") {
      column = 0;
      if (modifier) {
        row = 0;
      }
    }
    if (event.key === "End") {
      column = columns - 1;
      if (modifier) {
        row = count;
      }
    }
    if (event.key === "Tab") {
      column += event.shiftKey ? -1 : 1;
      if (column >= columns) {
        column = 0;
        row += 1;
      }
      if (column < 0) {
        column = columns - 1;
        row -= 1;
      }
    }
    select(
      Math.max(0, Math.min(count, row)),
      Math.max(0, Math.min(columns - 1, column)),
      event.shiftKey && event.key !== "Tab",
    );
  }
}
