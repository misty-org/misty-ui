// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// Insert ▸ Table's size grid — the hover grid Word and Google Docs both open from
// their Insert Table button.
//
// Extracted from `main.js` (`109` HF-085) when its size label was found printing
// the same table two ways: "4 × 3" here and "3×4 table" on the Table band one
// click later. The fix is one formatter (`tableSizeLabel`, beside the band's own
// hint in `table_band.mjs`), and the extraction is what paid the `main.js` ratchet
// for the round that fixed it. The grid reached the application through exactly
// three things — the caret's insertion, the popover pair and the Viewing-mode
// refusal — so it arrives here as an `io` and nothing in it reads editor state.
//
// It is a real grid, not eighty anonymous buttons: rows carry `role="row"` (with
// `display: contents`, so the ten-column CSS grid is untouched), every cell has
// the size it inserts as its accessible name, and one roving tab stop plus arrow
// keys makes it navigable. Insertion lives on the cell's `click`, so the pointer
// and the keyboard travel the same path instead of the keyboard having none.
import { tableSizeLabel } from "./table_band";
import { closePopover, definePopover, onButton, openPopover, popoverIsOpen, type Popover } from "./popover_manager";
import { currentScope, defineLocal, defineSlice, elementOf } from "./scope";

export interface TableGridPickerIo {
  button: HTMLElement;
  blocked(): boolean;
  insert(rows: number, columns: number): Promise<boolean>;
  focusEditor(): void;
}

/** The grid's extent: Word's own Insert Table grid is 10 × 8. */
export const GRID_ROWS = 8;
export const GRID_COLS = 10;

/** What the Insert table menu renders: the size under the pointer (`rows` × `columns`, 0 for none), the preview
 *  line (null for the idle line) and the cell holding the grid's one tab stop. */
export const tableGridSlice = defineSlice("tableGrid", () => ({
  rows: 0,
  columns: 0,
  label: null as string | null,
  stopRow: 1,
  stopColumn: 1,
}));

export interface TableGridKey {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  preventDefault(): void;
}

/** The menu's handlers, installed by `createTableGridPicker` (the cells) and `createTableProps` (Draw table). */
export const tableGridLocal = defineLocal("tableGrid", () => ({
  preview: null as ((rows: number, columns: number) => void) | null,
  insert: null as ((rows: number, columns: number) => void) | null,
  keydown: null as ((event: TableGridKey, rows: number, columns: number) => void) | null,
  draw: null as (() => void) | null,
}));

/** The ref name a grid cell is rendered under. */
export const tableGridCellName = (r: number, c: number) => `tableGridCell:${r}:${c}`;

/**
 * Wires the grid to its popover.
 *
 * @param {object} io
 * @param {HTMLElement} io.button `#insertTableBtn`.
 * @param {() => boolean} io.blocked the Viewing-mode refusal. It reports its own
 *        sentence; `true` means "refused, do not open".
 * @param {(rows: number, columns: number) => Promise<boolean>} io.insert inserts
 *        the table at the caret; `false` when there was nowhere to insert it.
 * @param {() => void} io.focusEditor puts the keyboard back on the document.
 * @returns {{ popover: object }}
 */
export function createTableGridPicker(io: TableGridPickerIo): { popover: Popover } {
  const scope = currentScope();
  /** Whether 1-based `r`/`c` is inside the grid. */
  const inGrid = (r: number, c: number) => r >= 1 && r <= GRID_ROWS && c >= 1 && c <= GRID_COLS;

  function highlight(rows: number, columns: number) {
    tableGridSlice.set(scope, { rows, columns, label: rows ? tableSizeLabel(columns, rows) : null });
  }

  /** Moves the single tab stop to `r`/`c`, previews that size, and focuses it —
   *  the roving-tabindex pattern, so Tab enters the grid once and the arrows do
   *  the rest. */
  function focusCell(r: number, c: number) {
    if (!inGrid(r, c)) return;
    tableGridSlice.set(scope, { stopRow: r, stopColumn: c });
    highlight(r, c);
    elementOf(scope, tableGridCellName(r, c))?.focus();
  }

  async function insertFrom(r: number, c: number) {
    if (!(await io.insert(r, c))) return;
    closePopover(popover);
    io.focusEditor();
  }

  const local = tableGridLocal(scope);
  local.preview = highlight;
  local.insert = (r, c) => void insertFrom(r, c);
  local.keydown = (e, r, c) => {
    const step = ({ ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] } as Record<string, [number, number]>)[e.key];
    if (step) {
      if (!inGrid(r + step[0], c + step[1])) return; // at an edge: stay put rather than wrapping to a different size
      e.preventDefault();
      focusCell(r + step[0], c + step[1]);
    } else if (e.key === "Home") {
      e.preventDefault();
      focusCell(e.ctrlKey || e.metaKey ? 1 : r, 1);
    } else if (e.key === "End") {
      e.preventDefault();
      focusCell(e.ctrlKey || e.metaKey ? GRID_ROWS : r, GRID_COLS);
    } else if (e.key === "Escape") {
      e.preventDefault();
      closePopover(popover);
      io.button.focus();
    }
    // Enter and Space need no handling: these are real buttons, so the browser
    // turns them into the same `click` the pointer path uses.
  };

  // The grid picker is a dialog-opening insert, so it refuses BEFORE it opens —
  // the same as Symbol, Emoji, Field and Drop cap, and for the reason
  // `insert-surface.spec.mjs` states for those: a reader must never be led into
  // choosing a size that cannot be applied. Registered ahead of `registerPopover`
  // so it runs first on the same button, and it stops there; the refusal itself is
  // still the editor's one choke point, not a disabled control.
  io.button.addEventListener("click", (event) => {
    if (popoverIsOpen(popover) || !io.blocked()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  });
  const popover = definePopover("insertTable", () => {
    // Opening puts the keyboard inside the grid at 1×1. Without this the popover
    // opened behind the focus ring and Tab walked past it into the rest of the
    // page, which is what made the whole picker pointer-only.
    focusCell(1, 1);
    highlight(0, 0);
  }, {}, scope);
  scope.elements.set("popover:insertTable:button", io.button);
  onButton(io.button, (event) => {
    if (popoverIsOpen(popover)) closePopover(popover);
    else openPopover(popover, { keyboard: event.detail === 0 });
  });
  return { popover };
}
