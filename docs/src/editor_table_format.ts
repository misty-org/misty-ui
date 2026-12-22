// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// Table and cell formatting from the ribbon: the cell format menu, the table
// popover and the breaks menu. runNodeEdit stays in main.js. Moved out of
// `main.js` unchanged (docs/177); it reaches the rest of the editor only
// through the context `ed`.
import type { WasmDocument } from "../pkg/misty_docs_wasm";
import { bindBreaksMenu } from "./break_commands";
import { bindRadioGroup } from "./radio_group";
import { onButton, registerPopover } from "./popover_manager";
import { bindCellFormatMenu } from "./table_cell_chrome";
import type { CellFormatMenuHost } from "./table_cell_chrome";
import { currentScope, elementOf } from "./scope";

export interface TableFormatSelection {
  focus: { node: string };
}

export interface TableFormatContext {
  readonly doc: WasmDocument | null;
  readonly selection: TableFormatSelection | null;
  tableFmtMenu: HTMLElement;
  tableBtn: HTMLElement;
  tableRange: {
    formatRange(apply: Parameters<CellFormatMenuHost["formatRange"]>[0], caretNode: string): boolean;
  };
  runNodeEdit: CellFormatMenuHost["runNodeEdit"];
  hexToRgb: CellFormatMenuHost["hexToRgb"];
  BREAK_IO: Parameters<typeof bindBreaksMenu>[0];
}

/** Installs this domain on the editor context `ed` (docs/177) and returns what the rest
 *  of the editor calls. Runs once, from `main.js`, at the point this code used to sit. */
export function createTableFormat(ed: TableFormatContext) {
  // -- Table & cell formatting (a single-node edit: applies to the caret's cell) --


  // The cell-format popover and the split-cell dialog are `table_cell_chrome.mjs`;
  // what stays here is the editor state they need. `formatRange` is the one line
  // that removed the old *"put the caret in the cell to format it"* refusal: the
  // caret's own node passed twice is a one-cell range, so one path serves both.
  const scope = currentScope();
  const cellFormatMenu = bindCellFormatMenu({
    menu: ed.tableFmtMenu,
    shade: elementOf<HTMLInputElement>(scope, "cellShade")!,
    shadeNone: elementOf(scope, "cellShadeNone")!,
    vAlign: elementOf(scope, "cellVAlign"),
    cellBorderColor: elementOf<HTMLInputElement>(scope, "cellBorderColor")!,
    tableBorderColor: elementOf<HTMLInputElement>(scope, "tableBorderColor")!,
    borderWeight: elementOf<HTMLSelectElement>(scope, "borderWeight"),
    borderStyle: elementOf<HTMLSelectElement>(scope, "borderStyle"),
    doc: () => ed.doc,
    caretNode: () => (ed.selection && ed.doc ? ed.selection.focus.node : ""),
    formatRange: (apply) =>
      ed.selection && ed.doc ? ed.tableRange.formatRange(apply, ed.selection.focus.node) : false,
    runNodeEdit: ed.runNodeEdit,
    onButton,
    bindRadioGroup,
    hexToRgb: ed.hexToRgb,
  });
  const tablePopover = registerPopover(ed.tableBtn, ed.tableFmtMenu, () => cellFormatMenu.reflect());
  bindBreaksMenu(ed.BREAK_IO);

  return { tablePopover };
}
