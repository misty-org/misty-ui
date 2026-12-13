// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// The table tools beyond rows and columns: Insert Table by size, Convert Text to
// Table and Table to Text, Split Table, Insert and Delete Cells with a shift, the
// six table style options, and cell text direction (`docs/153` table rows;
// `109` RM-26, RM-27, RM-37).
//
// ## The competitive standard, and which one this follows
//
// * **Word** — Insert ▸ Table ▸ Insert Table… (typed rows and columns), Convert
//   Text to Table… (separator, column count, autofit), Layout ▸ Convert to Text
//   (separator), Layout ▸ Split Table (Ctrl+Shift+Enter), the Insert Cells and
//   Delete Cells dialogs (shift right/down, shift left/up, entire row, entire
//   column), Table Design ▸ Table Style Options (six checkboxes), and Layout ▸
//   Text Direction.
// * **ONLYOFFICE** — the same set: `Common.Views.InsertTableDialog`,
//   `TextToTableDialog.js:392-406` (paragraphs, tabs, semicolons, other; fixed,
//   contents, window), `TableToTextDialog.js:164-203` (plus "convert nested
//   tables"), the table break chord (`sdkjs/word/Editor/Shortcuts.js:188`),
//   `DE.Views.CellsRemoveDialog` (`locale/en.json:2269-2272`), the six banding
//   checkboxes in Table settings, and horizontal / rotate down / rotate up on the
//   cell menu (`DE.Views.DocumentHolder.directionText`).
// * **Google Docs** — none of the conversions, no cell shifts, no split; a
//   header-row pin in Table properties.
//
// **Followed: Word, with ONLYOFFICE's "convert nested tables" box**, because the
// two products that offer these agree, and Word's dialogs are the superset (it
// has commas and the shift-up / shift-down cell moves ONLYOFFICE lacks).
//
// ## What this module is
//
// The dialogs and the two ribbon popovers, and the functions the command tree in
// `table_commands.mjs` calls. Every edit is ONE engine call (`table_tools.rs` in
// `casual-doc-wasm`, over `casual_doc_command::table_tools`) through the editor's
// one gated `runEdit`, so each is one undo step and every refusal is the engine's
// own sentence. Nothing here reads the document except through those calls.
import type { EditResult, WasmDocument } from "../pkg/casual_doc_wasm";
import { t } from "./i18n";
import { defineModal } from "./modal";
import { closePopover, definePopover, popoverIsOpen, type Popover } from "./popover_manager";
import { bindCommand } from "./control_state";
import { currentScope, defineLocal, defineSlice, elementOf, maybeCurrentScope, type DocsScope } from "./scope";

export type TableToolsPopover = Popover;

export interface TableToolsDeps {
  doc(): WasmDocument | null;
  caretNode(): string | null | undefined;
  selectionEnds(): readonly [string, string] | null | undefined;
  cellRange(): ReadonlyArray<string | null | undefined> | null | undefined;
  runEdit(fn: () => unknown, options?: { gate?: boolean }): Promise<boolean>;
  status(text: string, kind?: string): void;
  suggesting?(): boolean;
  fallbackFocus(): HTMLElement | null;
  afterEdit(): void;
}

export type TableToolsDialogKind = "insertTable" | "textToTable" | "tableToText" | "insertCells" | "deleteCells";

export interface TableToolsDialog {
  open(): void;
  close(): void;
  readonly element: HTMLElement | null;
}

interface TableToolsDialogSpec {
  initialFocus: () => string;
  apply(): Promise<boolean>;
  prepare?(): boolean;
}

/** One row of the style options or text direction popover, as it renders. */
export interface TableChoiceRow {
  readonly value: string;
  readonly labelKey: string;
  readonly on: boolean;
}

/** What the table tools' dialogs, popovers and the Table properties panel's six boxes render. The dialogs' fields
 *  keep what was typed between openings, as their markup did. */
export const tableToolsSlice = defineSlice("tableTools", () => ({
  insertColumns: "5",
  insertRows: "2",
  textColumns: "1",
  textAutofit: "fixed",
  textSeparator: "tab",
  textOther: "",
  tableSeparator: "tab",
  tableOther: "",
  tableNested: true,
  insertShift: "right",
  deleteShift: "left",
  lookRows: [] as readonly TableChoiceRow[],
  directionRows: [] as readonly TableChoiceRow[],
  look: {} as Readonly<Record<string, boolean>>,
}));

export type TableToolsField = keyof Omit<ReturnType<typeof tableToolsSlice.get>, "lookRows" | "directionRows" | "look">;

/** The handlers the regions call, per document. */
const tableToolsLocal = defineLocal("tableTools", () => ({
  instance: null as TableToolsInstance | null,
  dialogs: new Map<string, { cancel(): void; apply(): void }>(),
  separatorChanged: null as (() => void) | null,
  chooseLook: null as ((option: string, was: boolean) => void) | null,
  chooseDirection: null as ((direction: string) => void) | null,
  lookBoxChanged: null as ((option: string, on: boolean) => void) | null,
}));

/** A dialog's Cancel and ✕ (`key` is its modal's). */
export function cancelTableDialog(scope: DocsScope, key: string): void {
  tableToolsLocal(scope).dialogs.get(key)?.cancel();
}

/** A dialog's primary button. */
export function applyTableDialog(scope: DocsScope, key: string): void {
  tableToolsLocal(scope).dialogs.get(key)?.apply();
}

/** Convert Text to Table's separator changed: the suggested column count follows it. */
export function tableSeparatorChanged(scope: DocsScope): void {
  tableToolsLocal(scope).separatorChanged?.();
}

/** A style options row pressed; `was` is whether it was on. */
export function chooseTableLook(scope: DocsScope, option: string, was: boolean): void {
  tableToolsLocal(scope).chooseLook?.(option, was);
}

/** A text direction row pressed. */
export function chooseTableTextDirection(scope: DocsScope, direction: string): void {
  tableToolsLocal(scope).chooseDirection?.(direction);
}

/** One of the Table properties panel's six boxes changed. */
export function tableLookBoxChanged(scope: DocsScope, option: string, on: boolean): void {
  tableToolsSlice.set(scope, (state) => ({ look: { ...state.look, [option]: on } }));
  tableToolsLocal(scope).lookBoxChanged?.(option, on);
}

export type CellShiftArgs = [string, boolean] | [string] | [string, string, string];

export type CellShiftCall =
  | ["insertRow", [string, boolean]]
  | ["insertColumn", [string, boolean]]
  | ["insertTableCells", [string, string, string]]
  | ["deleteRow", [string]]
  | ["deleteColumn", [string]]
  | ["deleteTableCells", [string, string, string]];

export interface SeparatorArgs {
  separator: string;
  character: string;
}

export interface TableToolsInstance {
  openDialog(kind: string): void;
  splitTable(): Promise<boolean>;
  toggleLook(option: string, on: boolean): Promise<boolean>;
  lookOptions(): string[];
  textDirection(): string;
  setTextDirection(direction: string): Promise<boolean>;
  reflectProperties(): void;
  readonly popovers: { lookPopover: TableToolsPopover | null; directionPopover: TableToolsPopover | null };
}

/** The six table style options, in Word's Table Style Options order. */
export const LOOK_OPTIONS: readonly string[] = Object.freeze([
  "headerRow",
  "firstColumn",
  "totalRow",
  "lastColumn",
  "bandedRows",
  "bandedColumns",
]);

/** The three cell text directions ONLYOFFICE's cell menu offers. */
export const TEXT_DIRECTIONS: readonly string[] = Object.freeze(["horizontal", "rotateDown", "rotateUp"]);

/** Each option's and direction's catalogue key: the command id that names it,
 *  so the menu row and the popover say the same words. */
export const LOOK_KEYS: Readonly<Record<string, string>> = Object.freeze(Object.fromEntries(LOOK_OPTIONS.map((option) => [option, "table.look." + option])));
export const DIRECTION_KEYS: Readonly<Record<string, string>> = Object.freeze(
  Object.fromEntries(TEXT_DIRECTIONS.map((direction) => [direction, "table.textDirection." + direction])),
);

/** Text separators, in Word's dialog order. */
export const SEPARATORS: readonly string[] = Object.freeze(["paragraph", "tab", "comma", "semicolon", "other"]);

/** Autofit choices for Convert Text to Table. */
export const AUTOFIT: readonly string[] = Object.freeze(["fixed", "contents", "window"]);

/** The Insert Cells dialog's four choices, Word's order. */
export const INSERT_SHIFTS: readonly string[] = Object.freeze(["right", "down", "row", "column"]);

/** The Delete Cells dialog's four choices, Word's order. */
export const DELETE_SHIFTS: readonly string[] = Object.freeze(["left", "up", "row", "column"]);

/** The engine's own bounds for a new table (`casual_doc_command::table::MAX_NEW_TABLE`)
 *  and for a converted one (`table_tools::MAX_COLUMNS`, Word's 63). */
export const MAX_NEW_ROWS = 50;
export const MAX_NEW_COLUMNS = 20;
export const MAX_CONVERTED_COLUMNS = 63;

/** `raw` as a whole number in `min..=max`, or `null`. A blank, a fraction or a
 *  number out of range is `null`, never clamped: the dialog says what it wants
 *  rather than inserting a table nobody typed. O(1). */
export function wholeNumberIn(raw: unknown, min: number, max: number): number | null {
  const text = String(raw ?? "").trim();
  if (!/^\d+$/.test(text)) return null;
  const value = Number(text);
  return value >= min && value <= max ? value : null;
}

/** A separator choice as the engine's two arguments, or `null` for "other" with
 *  nothing typed (ONLYOFFICE's "You must type a character" case). The first
 *  CHARACTER is taken, not the first UTF-16 unit, so an astral symbol is one
 *  separator. O(length of `other`). */
export function separatorArgs(choice: string, other: unknown = ""): SeparatorArgs | null {
  const separator = SEPARATORS.includes(choice) ? choice : "tab";
  if (separator !== "other") return { separator, character: "" };
  const character = [...String(other)][0] ?? "";
  return character.trim() ? { separator, character } : null;
}

/**
 * The one engine call an Insert/Delete Cells choice makes, as `[method, args]`.
 *
 * The two whole-band choices are the band commands that already exist (Word's
 * "entire row" inserts above, "entire column" to the left), so the dialog never
 * grows a second row-insert path. O(1).
 */
export function cellShiftCall(kind: string, choice: string, anchor: string, focus: string): CellShiftCall {
  if (kind === "insert") {
    if (choice === "row") return ["insertRow", [anchor, false]];
    if (choice === "column") return ["insertColumn", [anchor, false]];
    return ["insertTableCells", [anchor, focus, choice === "down" ? "down" : "right"]];
  }
  if (choice === "row") return ["deleteRow", [anchor]];
  if (choice === "column") return ["deleteColumn", [anchor]];
  return ["deleteTableCells", [anchor, focus, choice === "up" ? "up" : "left"]];
}

/** The status-line sentence after each kind of edit. Keys, so a test without a
 *  catalogue can still read them. */
export const DONE_KEYS = Object.freeze({
  insertTable: "table.tools.inserted",
  textToTable: "table.tools.convertedFromText",
  tableToText: "table.tools.convertedToText",
  split: "table.tools.split",
  insertCells: "table.tools.cellsInserted",
  deleteCells: "table.tools.cellsDeleted",
});

/**
 * The tools the command tree, the palette and the ribbon call. A facade over
 * whichever instance `createTableTools` built, so `table_commands.mjs` and the
 * palette can import it without the editor context; before the editor boots
 * every member is a no-op that returns what "nothing here" means.
 */
export const tableTools = Object.freeze({
  openDialog: (kind: string, scope: DocsScope | null = maybeCurrentScope()) => instanceOf(scope)?.openDialog(kind),
  splitTable: (scope: DocsScope | null = maybeCurrentScope()) => instanceOf(scope)?.splitTable() ?? Promise.resolve(false),
  toggleLook: (option: string, on: boolean, scope: DocsScope | null = maybeCurrentScope()) => instanceOf(scope)?.toggleLook(option, on) ?? Promise.resolve(false),
  lookOptions: (scope: DocsScope | null = maybeCurrentScope()) => instanceOf(scope)?.lookOptions() ?? [],
  textDirection: (scope: DocsScope | null = maybeCurrentScope()) => instanceOf(scope)?.textDirection() ?? "",
  setTextDirection: (direction: string, scope: DocsScope | null = maybeCurrentScope()) => instanceOf(scope)?.setTextDirection(direction) ?? Promise.resolve(false),
  reflectProperties: (scope: DocsScope | null = maybeCurrentScope()) => instanceOf(scope)?.reflectProperties(),
});

function instanceOf(scope: DocsScope | null): TableToolsInstance | null {
  return scope ? tableToolsLocal(scope).instance : null;
}

/**
 * Builds the dialogs and popovers and installs them behind `tableTools`.
 *
 * `io` is the whole contact with the application:
 *
 *   `doc()`                 the open document, or null
 *   `caretNode()`           the caret's paragraph id, or null
 *   `selectionEnds()`       `[anchorNode, focusNode]` of the text selection
 *   `cellRange()`           `[anchorNode, focusNode]` of the cell range, or null
 *   `runEdit(fn, options)`  Promise<boolean>; one gated, undoable engine call
 *   `status(text, kind)`    the status line
 *   `fallbackFocus()`       where focus goes when a dialog's opener is gone
 *   `afterEdit()`           re-syncs the chrome
 */
export function createTableTools(io: TableToolsDeps): TableToolsInstance {
  const scope = currentScope();
  const local = tableToolsLocal(scope);
  const field = (name: string) => elementOf<HTMLInputElement>(scope, name);
  const value = (name: TableToolsField) => tableToolsSlice.get(scope)[name];

  /** The two corners a cell command acts on: the cell range when one is drawn
   *  in this table, else the caret's cell alone. */
  function cellCorners(): [string, string] | null {
    const range = io.cellRange();
    if (range?.[0]) return [range[0], range[1] ?? ""];
    const caret = io.caretNode();
    return caret ? [caret, ""] : null;
  }

  /** Runs one engine call and says so when it landed. `tracked`: the call
   *  records a tracked change itself, so Suggesting mode does not refuse it. */
  async function edit(thunk: () => unknown, doneKey: string, { tracked = false }: { tracked?: boolean } = {}): Promise<boolean> {
    const landed = await io.runEdit(thunk, { gate: !tracked });
    if (landed) {
      io.status(t(doneKey));
      io.afterEdit();
    }
    return landed;
  }

  // ---- Dialogs --------------------------------------------------------------

  /** One dialog: its modal controller and its apply function. */
  function dialog(key: string, { initialFocus, apply, prepare }: TableToolsDialogSpec): TableToolsDialog {
    const modal = defineModal(key, {
      initialFocus: () => elementOf(scope, initialFocus()),
      fallbackFocus: io.fallbackFocus,
      defaultAction: () => void apply(),
    }, scope);
    local.dialogs.set(key, { cancel: () => modal.close(), apply: () => void apply() });
    return {
      open() {
        if (!io.doc()) return;
        if (prepare && prepare() === false) return;
        modal.open();
      },
      close: () => modal.close(),
      get element() {
        return elementOf(scope, `modal:${key}`);
      },
    };
  }

  /** Marks `input` invalid with `message` and keeps the dialog open. */
  function refuse(input: HTMLInputElement | null | undefined, message: string): boolean {
    input?.setCustomValidity(message);
    input?.reportValidity();
    return false;
  }

  const dialogs: Record<TableToolsDialogKind, TableToolsDialog> = {
    insertTable: dialog("tableInsert", {
      initialFocus: () => "tableInsertColumns",
      prepare() {
        for (const name of ["tableInsertColumns", "tableInsertRows"]) field(name)?.setCustomValidity("");
        return Boolean(io.caretNode());
      },
      async apply() {
        const rowsInput = field("tableInsertRows");
        const columnsInput = field("tableInsertColumns");
        const columns = wholeNumberIn(value("insertColumns"), 1, MAX_NEW_COLUMNS);
        if (columns === null) {
          return refuse(columnsInput, t("table.tools.columnsRange", { max: MAX_NEW_COLUMNS }));
        }
        columnsInput?.setCustomValidity("");
        const rows = wholeNumberIn(value("insertRows"), 1, MAX_NEW_ROWS);
        if (rows === null) return refuse(rowsInput, t("table.tools.rowsRange", { max: MAX_NEW_ROWS }));
        rowsInput?.setCustomValidity("");
        const node = io.caretNode();
        const doc = io.doc();
        if (!node || !doc) return false;
        const landed = await edit(() => doc.insertTable(node, rows, columns), DONE_KEYS.insertTable);
        if (landed) dialogs.insertTable.close();
        return landed;
      },
    }),

    textToTable: dialog("textToTable", {
      initialFocus: () => "textToTableColumns",
      prepare() {
        const ends = io.selectionEnds();
        const doc = io.doc();
        if (!ends || !doc) return false;
        const columns = suggestedColumns(ends);
        if (columns < 0) {
          io.status(t("table.tools.selectParagraphs"), "warn");
          return false;
        }
        tableToolsSlice.set(scope, { textColumns: String(columns) });
        field("textToTableColumns")?.setCustomValidity("");
        return true;
      },
      async apply() {
        const ends = io.selectionEnds();
        const doc = io.doc();
        if (!ends || !doc) return false;
        const other = field("textToTableOther");
        const args = separatorArgs(String(value("textSeparator")), value("textOther"));
        if (!args) return refuse(other, t("table.tools.otherEmpty"));
        other?.setCustomValidity("");
        const columnsInput = field("textToTableColumns");
        const columns = wholeNumberIn(value("textColumns"), 1, MAX_CONVERTED_COLUMNS);
        if (columns === null) {
          return refuse(columnsInput, t("table.tools.columnsRange", { max: MAX_CONVERTED_COLUMNS }));
        }
        columnsInput?.setCustomValidity("");
        const autofit = String(value("textAutofit"));
        // Suggesting (`docs/183` §24): a tracked conversion, the table inserted
        // and the paragraphs struck, so Reject puts them back exactly.
        const suggesting = io.suggesting?.() === true;
        const landed = await edit(
          () => suggesting
            ? doc.suggestTextToTable(ends[0], ends[1], args.separator, args.character, columns, autofit, undefined, new Date().toISOString())
            : doc.convertTextToTable(ends[0], ends[1], args.separator, args.character, columns, autofit),
          DONE_KEYS.textToTable,
          { tracked: suggesting },
        );
        if (landed) dialogs.textToTable.close();
        return landed;
      },
    }),

    tableToText: dialog("tableToText", {
      initialFocus: () => `tableToTextSeparator:${value("tableSeparator")}`,
      prepare: () => Boolean(io.caretNode()),
      async apply() {
        const node = io.caretNode();
        const doc = io.doc();
        if (!node || !doc) return false;
        const other = field("tableToTextOther");
        const args = separatorArgs(String(value("tableSeparator")), value("tableOther"));
        if (!args) return refuse(other, t("table.tools.otherEmpty"));
        other?.setCustomValidity("");
        const nested = value("tableNested") === true;
        const landed = await edit(
          () => doc.convertTableToText(node, args.separator, args.character, nested),
          DONE_KEYS.tableToText,
        );
        if (landed) dialogs.tableToText.close();
        return landed;
      },
    }),

    insertCells: cellsDialog("insert", "tableInsertCells", "tableInsertCellsShift", "insertShift"),
    deleteCells: cellsDialog("delete", "tableDeleteCells", "tableDeleteCellsShift", "deleteShift"),
  };

  /** The Insert or Delete Cells dialog. */
  function cellsDialog(kind: string, key: string, group: string, choiceField: "insertShift" | "deleteShift"): TableToolsDialog {
    return dialog(key, {
      initialFocus: () => `${group}:${value(choiceField)}`,
      prepare: () => Boolean(cellCorners()),
      async apply() {
        const corners = cellCorners();
        const doc = io.doc();
        if (!corners || !doc) return false;
        const choice = String(value(choiceField) || (kind === "insert" ? "right" : "left"));
        const [method, args] = cellShiftCall(kind, choice, corners[0], corners[1]);
        const landed = await edit(
          () => (doc[method] as (this: WasmDocument, ...callArgs: CellShiftArgs) => EditResult).call(doc, ...args),
          kind === "insert" ? DONE_KEYS.insertCells : DONE_KEYS.deleteCells,
        );
        if (landed) dialogs[kind === "insert" ? "insertCells" : "deleteCells"].close();
        return landed;
      },
    });
  }

  /** The column count the text needs at the dialog's separator, or -1. */
  function suggestedColumns(ends: readonly [string, string]): number {
    const doc = io.doc();
    const args = separatorArgs(String(value("textSeparator")), value("textOther"));
    if (!doc || !args) return 1;
    return doc.textToTableColumns?.(ends[0], ends[1], args.separator, args.character) ?? -1;
  }

  // A different separator divides the text differently, so the column count the
  // dialog suggests follows it, as Word's does.
  local.separatorChanged = () => {
    const ends = io.selectionEnds();
    if (!ends) return;
    const columns = suggestedColumns(ends);
    if (columns > 0) tableToolsSlice.set(scope, { textColumns: String(columns) });
  };

  // ---- Style options and text direction -------------------------------------

  /** The style options on for the caret's table. O(document) — read when a
   *  surface opens, never on a keystroke. */
  function lookOptions(): string[] {
    const node = io.caretNode();
    const doc = io.doc();
    if (!node || !doc) return [];
    return [...(doc.tableLookOptions?.(node) ?? [])];
  }

  async function toggleLook(option: string, on: boolean): Promise<boolean> {
    const node = io.caretNode();
    const doc = io.doc();
    if (!node || !doc || !LOOK_OPTIONS.includes(option)) return false;
    const landed = await io.runEdit(() => doc.setTableLookOption(node, option, on), { gate: true });
    if (landed) {
      // Concatenated, never templated: the option name is its own catalogue entry.
      const state = on ? t("table.tools.lookOn") : t("table.tools.lookOff");
      io.status(state + " " + t(LOOK_KEYS[option]));
      io.afterEdit();
      reflectAll();
    }
    return landed;
  }

  function textDirection(): string {
    const node = io.caretNode();
    const doc = io.doc();
    return node && doc ? (doc.cellTextDirectionAt?.(node) ?? "") : "";
  }

  async function setTextDirection(direction: string): Promise<boolean> {
    const corners = cellCorners();
    const doc = io.doc();
    if (!corners || !doc || !TEXT_DIRECTIONS.includes(direction)) return false;
    const landed = await io.runEdit(
      () => doc.setCellTextDirection(corners[0], corners[1], direction),
      { gate: true },
    );
    if (landed) {
      io.status(t("table.tools.directionSet") + " " + t(DIRECTION_KEYS[direction]));
      io.afterEdit();
      reflectAll();
    }
    return landed;
  }

  /** A popover's rows, carrying their state. */
  function choices(values: readonly string[], labelKey: (value: string) => string, current: (value: string) => boolean): TableChoiceRow[] {
    return values.map((value) => ({ value, labelKey: labelKey(value), on: current(value) }));
  }

  function reflectLookMenu() {
    const on = new Set(lookOptions());
    tableToolsSlice.set(scope, { lookRows: choices(LOOK_OPTIONS, (option) => LOOK_KEYS[option], (option) => on.has(option)) });
  }

  function reflectDirectionMenu() {
    const current = textDirection() || "horizontal";
    tableToolsSlice.set(scope, { directionRows: choices(TEXT_DIRECTIONS, (direction) => DIRECTION_KEYS[direction], (direction) => direction === current) });
  }

  const lookPopover = definePopover("tableLook", reflectLookMenu, {}, scope);
  const directionPopover = definePopover("tableTextDirection", reflectDirectionMenu, {}, scope);
  local.chooseLook = (option, was) => void toggleLook(option, !was);
  local.chooseDirection = (direction) => {
    closePopover(directionPopover);
    void setTextDirection(direction);
  };

  // The Table properties panel's own six boxes (Word keeps them on Table Design,
  // ONLYOFFICE in Table settings; the inspector is this editor's settings panel).
  local.lookBoxChanged = (option, on) => void toggleLook(option, on);

  function reflectProperties() {
    const on = new Set(lookOptions());
    tableToolsSlice.set(scope, { look: Object.fromEntries(LOOK_OPTIONS.map((option) => [option, on.has(option)])) });
  }

  function reflectAll() {
    reflectProperties();
    if (popoverIsOpen(lookPopover)) reflectLookMenu();
    if (popoverIsOpen(directionPopover)) reflectDirectionMenu();
  }

  // ---- Ribbon buttons -------------------------------------------------------
  const ribbon: Array<[string, () => void]> = [
    ["table.splitTable", () => void instance.splitTable()],
    ["table.convertToText", () => instance.openDialog("tableToText")],
    ["table.insertCells", () => instance.openDialog("insertCells")],
    ["table.deleteCells", () => instance.openDialog("deleteCells")],
  ];
  for (const [command, run] of ribbon) bindCommand(command, run, scope);

  const instance: TableToolsInstance = {
    openDialog(kind: string) {
      dialogs[kind as TableToolsDialogKind]?.open();
    },
    async splitTable() {
      const node = io.caretNode();
      const doc = io.doc();
      if (!node || !doc) return false;
      return edit(() => doc.splitTable(node), DONE_KEYS.split);
    },
    toggleLook,
    lookOptions,
    textDirection,
    setTextDirection,
    reflectProperties,
    get popovers() {
      return { lookPopover, directionPopover };
    },
  };
  local.instance = instance;
  return instance;
}
