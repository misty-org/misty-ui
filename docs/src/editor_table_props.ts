// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The Table band, merge and split cells, the Table properties inspector, and
// the Insert table size grid. Moved out of `main.js` unchanged (docs/177); it
// reaches the rest of the editor only through the context `ed`.
import { registerModal } from "./modal";
import { onButton, closeAllPopovers, closePopover, registerPopover } from "./popover_manager";
import { tablePropertiesPatch as tablePatch } from "./table_properties_patch";
import { optionalInchesToTwips, signedInchesToTwips, twipsToDialogInches } from "./units";
import { bindSplitCellDialog } from "./table_cell_chrome";
import { announceTableEdit, bindTableBand, tableContextLabel } from "./table_band";
import { createTableGridPicker, tableGridLocal } from "./table_grid_picker";
import { createTableTools } from "./table_tools";
import { createTableBordersDialog } from "./table_borders_dialog";
import { createTablePosition, tablePosition } from "./table_position_dialog";
import { createTableDrawMode, tableDrawMode } from "./table_draw_mode";
import { t } from "./i18n";
import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { commit, currentScope, elementOf } from "./scope";
import { reflectControl } from "./control_state";
import { splitCellOnButton, splitCellRegisterModal } from "./split_cell_dialog_wiring";
import { tableAlignmentStop, tablePropertiesLocal, tablePropertiesSlice } from "./table_properties_wiring";

export interface TablePropsRunEditOptions {
  gate?: boolean;
}

export interface EditorTablePropsEd {
  doc: WasmDocument | null;
  selection: { anchor: { node: string; offset: number }; focus: { node: string; offset: number } } | null;
  pagesEl: HTMLElement;
  reviewMode: string;
  tableRibbon: HTMLElement;
  tableRange: {
    clear(): void;
    get(): { anchorNode: string; focusNode: string } | null | undefined;
    descriptor(): { anchorNode?: string; focusNode?: string } | null | undefined;
  };
  mergeCellsBtn: HTMLElement;
  splitCellBtn: HTMLElement;
  tablePropertiesBtn: HTMLElement;
  tablePopover: Parameters<typeof closePopover>[0];
  insertTableBtn: HTMLElement;
  runEdit(fn: () => EditResult, options?: TablePropsRunEditOptions): Promise<boolean>;
  runNodeEdit(edit: (node: string) => EditResult): unknown;
  selectTableContext: Parameters<typeof bindTableBand>[0]["selectTableContext"];
  caretTableColumn: Parameters<typeof bindTableBand>[0]["caretTableColumn"];
  setStatus(text: string, kind?: string): void;
  updateToolbar(): void;
  toggleParagraphProperties(open: boolean): void;
  blockMutationInViewing(): boolean;
  focusEditorSurface(): void;
  pointToTwip: Parameters<typeof createTableDrawMode>[0]["pointToTwip"];
  scaleOf: Parameters<typeof createTableDrawMode>[0]["scaleOf"];
  anchorAt: Parameters<typeof createTableDrawMode>[0]["anchorAt"];
}

/** Installs this domain on the editor context `ed` (docs/177) and returns what the rest
 *  of the editor calls. Runs once, from `main.js`, at the point this code used to sit. */
export function createTableProps(ed: EditorTablePropsEd) {
  const scope = currentScope();
  bindTableBand({
    root: ed.tableRibbon,
    onButton,
    getDoc: () => ed.doc,
    getSelection: () => ed.selection,
    runEdit: ed.runEdit,
    clearTableSelection: () => ed.tableRange.clear(),
    selectTableContext: ed.selectTableContext,
    caretTableColumn: ed.caretTableColumn,
    status: (text: string) => ed.setStatus(text),
  });

  onButton(ed.mergeCellsBtn, async () => {
    // The "select something first" branch that used to be here was UNREACHABLE —
    // the button is disabled whenever fewer than two cells are selected — and it
    // carried a second, divergent copy of the menu's own sentence. The band's
    // disabled reason is now that one sentence, from the catalogue (`docs/141`
    // TBL-03, TBL-05).
    //
    // `mergeTableCellRange` takes the RECTANGLE, not one of the three degenerate
    // shapes a mode string could name, so an arbitrary drag merges (TBL-17).
    const range = ed.tableRange.get();
    if (!ed.selection || !ed.doc || !range) return;
    await announceTableEdit(ed.runEdit(() => ed.doc!.mergeTableCellRange(range.anchorNode, range.focusNode), { gate: true }), "merge", ed.setStatus);
    ed.tableRange.clear();
    ed.updateToolbar();
  });

  const splitCellDialogView = bindSplitCellDialog({
    dialog: elementOf(scope, "modal:splitCell")!,
    rows: elementOf<HTMLInputElement>(scope, "splitCellRows")!,
    columns: elementOf<HTMLInputElement>(scope, "splitCellColumns")!,
    open: ed.splitCellBtn,
    close: elementOf(scope, "splitCellClose")!,
    cancel: elementOf(scope, "splitCellCancel")!,
    confirm: elementOf(scope, "splitCellConfirm")!,
    fallbackFocus: () => ed.pagesEl,
    registerModal: splitCellRegisterModal(scope),
    onButton: splitCellOnButton(scope),
    runEdit: (fn: () => EditResult, options?: TablePropsRunEditOptions) => ed.runEdit(fn, options),
    doc: () => ed.doc,
    caretNode: () => (ed.selection && ed.doc ? ed.selection.focus.node : ""),
    afterSplit: () => {
      ed.tableRange.clear();
      ed.updateToolbar();
    },
  });
  const toggleSplitCellDialog = (open?: boolean) => splitCellDialogView.toggle(Boolean(open));

  // -- Table properties inspector ----------------------------------------------
  let tablePropertiesCurrent: Record<string, unknown> | null = null;
  let tablePropertiesNode: string | null = null;

  /** An optional inches field's value → twips, or -1 for "leave it unset". */
  function updateTableRowHeightField() {
    const automatic = tablePropertiesSlice.get(scope).rowHeightRule === "auto";
    if (automatic) elementOf<HTMLInputElement>(scope, "tableRowHeight")?.setCustomValidity("");
  }

  const panelOf = () => elementOf(scope, "tablePropertiesPanel");
  const panelHidden = () => panelOf()?.hidden ?? true;

  function reflectTableProperties(node: string | null | undefined = ed.selection?.focus.node) {
    if (!ed.doc || node == null) return false;
    const info = ed.doc.tableInfo(node);
    if (!info.found) {
      info.free();
      return false;
    }

    tablePropertiesNode = node;
    const rowHeightRule = info.rowHeightRule || "auto";
    const fields = {
      context: tableContextLabel(info),
      caption: info.caption || "",
      description: info.description || "",
      headerRow: info.headerRow,
      fixedLayout: info.fixedLayout,
      // a merged table sizes its grid columns too (docs/171)
      columnWidth: twipsToDialogInches(info.columnWidthTwips),
      columnWidthNote: "Sets the width of the current column.",
      width: twipsToDialogInches(info.tableWidthTwips),
      indent: twipsToDialogInches(info.tableIndentTwips),
      rowHeight: twipsToDialogInches(info.rowHeightTwips),
      rowHeightRule,
      cellMargin: twipsToDialogInches(info.cellMarginTwips),
      cellSpacing: twipsToDialogInches(info.cellSpacingTwips),
      alignment: info.alignment,
    };
    tablePropertiesSlice.set(scope, fields);
    updateTableRowHeightField();
    tableTools.reflectProperties();
    tablePosition.reflect();

    tablePropertiesCurrent = {
      alignment: info.alignment,
      tableWidthTwips: optionalInchesToTwips(fields.width),
      tableIndentTwips: signedInchesToTwips(fields.indent),
      fixedLayout: info.fixedLayout,
      headerRow: info.headerRow,
      columnWidthTwips: optionalInchesToTwips(fields.columnWidth),
      rowHeightTwips:
        rowHeightRule === "auto" ? -1 : optionalInchesToTwips(fields.rowHeight),
      rowHeightRule,
      cellMarginTwips: optionalInchesToTwips(fields.cellMargin),
      cellSpacingTwips: optionalInchesToTwips(fields.cellSpacing),
      caption: fields.caption,
      description: fields.description,
    };
    info.free();
    return true;
  }

  /** The alignment group's own Tab stop — what the panel focuses on open. */
  function focusAlignment() {
    const stop = tableAlignmentStop(tablePropertiesSlice.get(scope).alignment);
    elementOf(scope, `tableAlign:${stop}`)?.focus({ preventScroll: true });
  }

  /** `follow`: opened because the Properties panel follows the selection into a
   *  table (D5), so the caret stays in the document rather than moving here. */
  function toggleTableProperties(open?: boolean, { follow = false }: { follow?: boolean } = {}) {
    const show = open ?? panelHidden();
    if (show && !reflectTableProperties()) return;
    // Close-focus is the dock's (`dock_manager.mjs`, audit DIALOGS-05): the
    // recorded invoker, or the document. Not the ribbon's Table button.
    const panel = panelOf();
    if (panel) panel.hidden = !show;
    reflectControl(ed.tablePropertiesBtn, { expanded: show }, scope);
    if (show) {
      ed.toggleParagraphProperties(false);
      closePopover(ed.tablePopover);
      if (!follow) queueMicrotask(() => focusAlignment());
    }
  }

  ed.tablePropertiesBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    toggleTableProperties();
  });
  const local = tablePropertiesLocal(scope);
  local.applyFormula = () => {
    const formula = tablePropertiesSlice.get(scope).formula;
    if (!ed.selection || !ed.doc || !formula.trim()) return;
    ed.runNodeEdit((node) => ed.doc!.calculateTableFormula(node, formula));
  };
  local.close = () => toggleTableProperties(false);
  local.selectAlignment = (value, focus) => {
    tablePropertiesSlice.set(scope, { alignment: value });
    if (focus) elementOf(scope, `tableAlign:${value}`)?.focus();
    commitTableProperties();
  };
  local.change = (target) => {
    if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) {
      return;
    }
    if (target === elementOf(scope, "tableRowHeightRule")) {
      commit(() => tablePropertiesSlice.set(scope, { rowHeightRule: target.value }));
      updateTableRowHeightField();
    }
    commitTableProperties();
  };

  /** The form's live fields, named once so the patch builder is a pure function of
   *  its bag rather than of this file's eighteen consts. */
  const field = <T extends HTMLElement>(name: string): T => elementOf<T>(scope, name)!;
  const TABLE_PROPERTIES_FORM = {
    get width() { return field<HTMLInputElement>("tableWidth"); },
    get indent() { return field<HTMLInputElement>("tableIndent"); },
    get columnWidth() { return field<HTMLInputElement>("tableColumnWidth"); },
    get rowHeight() { return field<HTMLInputElement>("tableRowHeight"); },
    get rowHeightRule() { return field<HTMLSelectElement>("tableRowHeightRule"); },
    get cellMargin() { return field<HTMLInputElement>("tableCellMargin"); },
    get cellSpacing() { return field<HTMLInputElement>("tableCellSpacing"); },
    get fixedLayout() { return field<HTMLInputElement>("tableFixedLayout"); },
    get headerRow() { return field<HTMLInputElement>("tableHeaderRow"); },
    get caption() { return field<HTMLInputElement>("tableCaption"); },
    get description() { return field<HTMLInputElement>("tableDescription"); },
  };
  /** Validation and the CHANGED-only diff live in `table_properties_patch.mjs`,
   *  where a test can reach them — `main.js` has no exports, so the diff that
   *  decides whether eleven untouched properties are re-asserted was unreachable
   *  from node. */
  function tablePropertiesPatch() {
    return tablePatch(TABLE_PROPERTIES_FORM, { alignment: tablePropertiesSlice.get(scope).alignment ?? "left", current: tablePropertiesCurrent!, inchesToTwips: optionalInchesToTwips, signedInchesToTwips, rowHeightRequired: "Enter a row height or choose Auto." });
  }

  function commitTableProperties() {
    if (!ed.doc || !tablePropertiesCurrent || !tablePropertiesNode) return;
    const patch = tablePropertiesPatch();
    if (!patch) return;
    if (Object.keys(patch).length === 0) {
      return;
    }
    const applied = ed.runNodeEdit(() =>
      ed.doc!.applyTableProperties(tablePropertiesNode!, JSON.stringify(patch)),
    );
    if (applied) {
      const activeNode =
        ed.selection && ed.doc.inTable(ed.selection.focus.node) ? ed.selection.focus.node : null;
      if (activeNode == null) toggleTableProperties(false);
      else reflectTableProperties(activeNode);
      ed.setStatus("Table properties updated");
    }
  }
  // Escape on the ribbon button closes the panel, focus staying there. Escape
  // from INSIDE the panel is the dock's (`dock_manager.mjs`), like every panel's.
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    if (panelHidden() || document.activeElement !== ed.tablePropertiesBtn) return;
    event.preventDefault();
    toggleTableProperties(false);
  }, { signal: scope.signal });

  // -- Insert table: the size grid (`table_grid_picker.mjs`) --------------------
  createTableGridPicker({
    button: ed.insertTableBtn,
    blocked: () => ed.blockMutationInViewing(),
    insert: async (rows: number, columns: number) => {
      if (!ed.selection || !ed.doc) return false;
      await ed.runEdit(() => ed.doc!.insertTable(ed.selection!.focus.node, rows, columns), { gate: true });
      return true;
    },
    focusEditor: ed.focusEditorSurface,
  });

  // -- Table tools: Insert Table by size, conversions, Split Table, cell shifts,
  // style options and text direction (`table_tools.mjs`) ------------------------
  const tableTools = createTableTools({
    doc: () => ed.doc,
    caretNode: () => (ed.selection && ed.doc ? ed.selection.focus.node : null),
    selectionEnds: () => (ed.selection && ed.doc ? [ed.selection.anchor.node, ed.selection.focus.node] : null),
    cellRange: () => {
      const range = ed.tableRange.descriptor();
      return range?.anchorNode ? [range.anchorNode, range.focusNode] : null;
    },
    runEdit: (fn: () => unknown, options?: TablePropsRunEditOptions) => ed.runEdit(fn as () => EditResult, options),
    suggesting: () => ed.reviewMode === "suggesting",
    status: (text: string, kind?: string) => ed.setStatus(text, kind),
    fallbackFocus: () => ed.pagesEl,
    afterEdit: () => {
      ed.tableRange.clear();
      ed.updateToolbar();
    },
  });

  // -- Borders and shading, text wrapping and positioning, Draw table ----------
  // (`table_borders_dialog.mjs`, `table_position_dialog.mjs`, `table_draw_mode.mjs`;
  // `docs/153` table.borders-dialog, table.text-wrapping, table.position-dialog,
  // table.draw). Each is a facade the menu, the palette and the ribbon reach.
  const tableEditIo = {
    doc: () => ed.doc,
    caretNode: () => (ed.selection && ed.doc ? ed.selection.focus.node : ""),
    runEdit: (fn: () => EditResult, options?: TablePropsRunEditOptions) => ed.runEdit(fn, options),
    status: (text: string, kind?: string) => ed.setStatus(text, kind),
    registerModal,
    onButton,
    fallbackFocus: () => ed.pagesEl,
    afterEdit: () => {
      ed.updateToolbar();
      if (!panelHidden()) reflectTableProperties();
    },
  };
  createTableBordersDialog({
    ...tableEditIo,
    cellRange: () => {
      const range = ed.tableRange.descriptor();
      return range?.anchorNode ? [range.anchorNode, range.focusNode] : null;
    },
  });
  createTablePosition(tableEditIo);
  const drawButtons = () => [elementOf(scope, "tableDrawBtn"), elementOf(scope, "insertTableDrawBtn")].filter(Boolean) as HTMLElement[];
  createTableDrawMode({
    ...tableEditIo,
    pointToTwip: (page, event) => ed.pointToTwip(page, event),
    scaleOf: (page) => ed.scaleOf(page),
    anchorAt: (page, event) => ed.anchorAt(page, event),
    blocked: () => ed.blockMutationInViewing(),
    buttons: drawButtons,
    t,
  });
  // The Insert table popover's own row (Word: Insert ▸ Table ▸ Draw Table). The
  // Table band's button is the ribbon face `INSERT_SURFACE` wires.
  tableGridLocal(scope).draw = () => {
    closeAllPopovers();
    tableDrawMode.toggle();
  };

  /** Rebuilds the off-screen accessibility mirror for the caret's part of the
   *  document. The projection lives in `a11y_mirror.mjs`; what stays here is the
   *  editor state it needs and the gated toggle a mirror checkbox runs (HF-178). */
  return { reflectTableProperties, toggleSplitCellDialog, toggleTableProperties };
}
