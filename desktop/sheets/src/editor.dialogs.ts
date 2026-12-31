// SPDX-License-Identifier: Apache-2.0

// Declarative triggers and pure spreadsheet logic for dialogs, side panels,
// and context menus. All UI rendering lives in React components under
// `sheets/ui/`, backed by `sheetsUiSlice`.

import { setStatusAlert } from "./editor.i18n";
import { getSheetsUi, setSheetsUi, type SheetsContextMenuItem } from "./sheetsUiStore";
import {
  A1,
  afterFilterChange,
  applySort,
  canvas,
  cellRef,
  clearSelection,
  closePanel,
  colName,
  colXAt,
  deleteNote,
  doCopy,
  doCut,
  doPaste,
  doPasteMode,
  draw,
  effectiveRange,
  editNote,
  errText,
  gotoName,
  invalidateGrowth,
  isThreadedComment,
  openColumnPickList,
  openCommentsPane,
  openPanel,
  parseNameRange,
  readThread,
  renderTabs,
  resetView,
  rowHAt,
  rowYAt,
  selRect,
  select,
  sortRange,
  state,
  status,
  statusError,
  switchSheet,
  tryEdit,
  usedBounds,
  validationChevron,
  wasm,
} from "./editor.core";
import { editBands, followHyperlink, selectedBands, syncVolatileClock } from "./editor.selection";

export interface ThemeColorLink {
  slot: number;
  tint: number;
}

export interface CellBox {
  r0: number;
  c0: number;
  r1: number;
  c1: number;
  kind?: "cells" | "rows" | "cols";
}

export interface CfRuleParsed {
  kind: string;
  a?: string;
  b?: string;
  formula?: string;
}

export interface DefinedNameEntry {
  name: string;
  refersTo: string;
  sheet: number;
  scope?: string;
  comment?: string;
  hidden?: boolean;
}

export type MessageBoxIcon = "warning" | "info" | "error";
export type MessageBoxButtons = "ok" | "okCancel" | "retryCancel" | "yesNo" | "yesNoCancel" | "sortCancel";

export interface MessageBoxOptions {
  icon?: MessageBoxIcon;
  field?: HTMLElement | null;
  title?: string;
  buttons?: MessageBoxButtons;
  defaultButton?: string;
  choices?: [string, string][] | null;
  choice?: string;
}

export interface MessageBoxChoiceResult {
  answer: string;
  choice: string;
}

export interface GoToResolution {
  sheet: number;
  boxes: CellBox[];
}

interface FilterRegionEntry {
  r0: number;
  c0: number;
  c1: number;
}

interface FilterInfoEntry {
  r0: number;
  c0: number;
  r1: number;
  c1: number;
}

interface TableInfoEntry {
  name: string;
  r0: number;
  c0: number;
  r1: number;
  c1: number;
  style: string;
  headers: number;
  totals: number;
}

interface FilterValueItem {
  v: string;
  c: boolean;
}

interface FilterValuesPayload {
  values?: FilterValueItem[];
  custom?: boolean;
  truncated?: boolean;
}

interface CellSnapshot {
  t?: string;
  n?: number | boolean;
}

interface HyperlinkInfo {
  target?: string;
  location?: string;
  tooltip?: string;
  formula?: boolean;
}

interface SheetProtectionInfo {
  on?: boolean;
  password?: boolean;
  allow?: Record<string, boolean>;
}

interface ValidationPromptInfo {
  title?: string;
  text?: string;
}

export interface GoalSeekResult {
  found: boolean;
  display: string;
  input: number | null;
  inputText: string;
}

export const PROTECTED_SHEET_TEXT =
  "The cell or chart you're trying to change is on a protected sheet. To make a change, unprotect the sheet. You might be requested to enter a password.";

export const LAST_SHEET_TEXT =
  "A workbook must contain at least one visible worksheet. To hide, delete, or move the selected sheet(s), you must first insert a new sheet or unhide a sheet that is already hidden.";

export const PIVOT_CELL_TEXT = "Cannot change this part of a PivotTable report.";

export const PROTECT_OPTIONS: [string, string][] = [
  ["selectLockedCells", "Select locked cells"],
  ["selectUnlockedCells", "Select unlocked cells"],
  ["formatCells", "Format cells"],
  ["formatColumns", "Format columns"],
  ["formatRows", "Format rows"],
  ["insertColumns", "Insert columns"],
  ["insertRows", "Insert rows"],
  ["insertHyperlinks", "Insert hyperlinks"],
  ["deleteColumns", "Delete columns"],
  ["deleteRows", "Delete rows"],
  ["sort", "Sort"],
  ["autoFilter", "Use AutoFilter"],
  ["pivotTables", "Use PivotTable & PivotChart"],
  ["objects", "Edit objects"],
  ["scenarios", "Edit scenarios"],
];

export const MAX_COL_CHARS = 255;
export const MAX_ROW_POINTS = 409.5;
const GOTO_MAX_ROWS = 1_048_576;
const GOTO_MAX_COLS = 16_384;

export const goToRecent: string[] = [];
export const gsLast = { to: "", change: "" };
export const gtsState = { last: "notes" };

const ENGINE_ALERTS = new Map<string, string>([
  ["this sheet is protected — unprotect it to change locked cells", PROTECTED_SHEET_TEXT],
  ["cannot delete the last sheet", LAST_SHEET_TEXT],
  ["a workbook needs at least one visible sheet", LAST_SHEET_TEXT],
]);

export function initDialogs(): void {
  setStatusAlert((text: unknown) => {
    const box = ENGINE_ALERTS.get(String(text));
    if (!box) return false;
    void messageBox(box);
    return true;
  });
}

export function reportImportIssues(): void {
  let summary = "";
  try { summary = wasm.session_import_summary(); } catch {}
  if (!summary) return;
  const cur = getSheetsUi()?.statusText ?? "";
  setSheetsUi({ statusText: cur ? `${cur} — ${summary}` : summary, statusKind: "warn" });
}

// ---- Message Box & Confirm Modal -----------------------------------------

export const messageBoxUp = (): boolean => getSheetsUi()?.modal?.kind === "messageBox";

function buttonsFor(kind: MessageBoxButtons): { id: string; label: string; primary?: boolean }[] {
  switch (kind) {
    case "okCancel":
      return [{ id: "ok", label: "OK", primary: true }, { id: "cancel", label: "Cancel" }];
    case "retryCancel":
      return [{ id: "retry", label: "Retry", primary: true }, { id: "cancel", label: "Cancel" }];
    case "yesNo":
      return [{ id: "yes", label: "Yes", primary: true }, { id: "no", label: "No" }];
    case "yesNoCancel":
      return [{ id: "yes", label: "Yes", primary: true }, { id: "no", label: "No" }, { id: "cancel", label: "Cancel" }];
    case "sortCancel":
      return [{ id: "sort", label: "Sort", primary: true }, { id: "cancel", label: "Cancel" }];
    case "ok":
    default:
      return [{ id: "ok", label: "OK", primary: true }];
  }
}

export function messageBox(
  message: string,
  options: MessageBoxOptions & { choices: [string, string][] },
): Promise<MessageBoxChoiceResult>;
export function messageBox(
  message: string,
  options?: MessageBoxOptions,
): Promise<string>;
export function messageBox(
  message: string,
  options: MessageBoxOptions = {},
): Promise<string | MessageBoxChoiceResult> {
  const { icon = "warning", field = null, title = "Misty Sheets", buttons = "ok", choices = null, choice } = options;
  return new Promise((resolve) => {
    setSheetsUi({
      modal: {
        kind: "messageBox",
        title,
        message,
        icon,
        buttons: buttonsFor(buttons),
        choices: choices ?? undefined,
        initialChoice: choice ?? choices?.[0]?.[0],
        onResolve: (answer, pickedChoice) => {
          setSheetsUi({ modal: null });
          if (field && field.isConnected) {
            field.focus();
            if ("select" in field && typeof (field as HTMLInputElement).select === "function") {
              (field as HTMLInputElement).select();
            }
          } else {
            canvas?.focus();
          }
          if (choices) resolve({ answer, choice: pickedChoice ?? "" });
          else resolve(answer);
        },
      },
    });
  });
}

export function confirmModal(title: string, message: string, confirmLabel = "OK"): Promise<boolean> {
  return new Promise((resolve) => {
    setSheetsUi({
      modal: {
        kind: "confirm",
        title,
        message,
        confirmLabel,
        onResolve: (ok) => {
          setSheetsUi({ modal: null });
          canvas?.focus();
          resolve(ok);
        },
      },
    });
  });
}

// ---- Dialog Triggers -----------------------------------------------------

export function manageCfRules(): void {
  setSheetsUi({ modal: { kind: "manageCf" } });
}

export function formatCellsDialog(): void {
  setSheetsUi({ modal: { kind: "formatCells" } });
}

export function cellStyleGallery(): void {
  let styles: unknown[] = [];
  try { styles = JSON.parse(wasm.session_cell_styles()) as unknown[]; } catch {}
  if (!styles.length) { status.textContent = "no cell styles available"; return; }
  setSheetsUi({ modal: { kind: "cellStyles" } });
}

export function customFormatDialog(): void {
  let initial = "";
  let sample: number | string | null = null;
  try {
    const info = JSON.parse(wasm.session_cell_format(state.sheet, state.sel.row, state.sel.col)) as { nf?: string };
    initial = info.nf || "";
    const snap = (JSON.parse(wasm.session_cells(state.sheet, state.sel.row, state.sel.col, state.sel.row, state.sel.col)) as CellSnapshot[])[0];
    if (snap && snap.n !== undefined && snap.n !== false) sample = Number(snap.n);
    else if (snap?.t) sample = snap.t;
  } catch {}
  setSheetsUi({
    modal: {
      kind: "customFormat",
      initial,
      sample,
      onApply: (fmt) => {
        const r = effectiveRange();
        tryEdit(() => wasm.session_set_number_format(state.sheet, r.r0, r.c0, r.r1, r.c1, fmt));
        draw();
      },
    },
  });
}

export async function sortDialog(): Promise<void> {
  setSheetsUi({ modal: { kind: "sort" } });
}

export function conditionDialog(col: number): void {
  setSheetsUi({ modal: { kind: "condition", col } });
}

export function hyperlinkDialog(): void {
  setSheetsUi({ modal: { kind: "hyperlink" } });
}

export function removeHyperlink(): void {
  tryEdit(() => wasm.session_set_hyperlink(state.sheet, state.sel.row, state.sel.col, "", "", "", ""));
  draw();
}

export function tableDialog(): void {
  let existing: TableInfoEntry | null = null;
  try {
    existing = JSON.parse(wasm.session_table_at(state.sheet, state.sel.row, state.sel.col)) as TableInfoEntry | null;
  } catch {}
  if (existing) { openPanel("table"); return; }
  setSheetsUi({ modal: { kind: "createTable" } });
}

export function convertTableToRange(): void {
  try {
    wasm.session_remove_table(state.sheet, state.sel.row, state.sel.col);
    status.textContent = "table converted to range";
    refreshTablePanel();
    draw();
  } catch (e) {
    statusError(errText(e));
  }
}

export function pasteSpecialDialog(): void {
  if (!wasm.session_clip_has()) { status.textContent = "clipboard is empty"; return; }
  setSheetsUi({ modal: { kind: "pasteSpecial" } });
}

export function textToColumnsDialog(): void {
  setSheetsUi({ modal: { kind: "textToColumns" } });
}

export function documentPropertiesDialog(): void {
  setSheetsUi({ modal: { kind: "properties" } });
}

export function insertDeleteDialog(insert: boolean): void {
  setSheetsUi({ modal: { kind: "insertDelete", insert } });
}

export function goToDialog(): void {
  setSheetsUi({ modal: { kind: "goTo" } });
}

export function goToSpecialDialog(): void {
  setSheetsUi({ modal: { kind: "goToSpecial" } });
}

export function openNameManager(): void {
  setSheetsUi({ modal: { kind: "nameManager" } });
}

export function nameDialog(editing: DefinedNameEntry | null = null, fromManager = false): void {
  setSheetsUi({ modal: { kind: "editName", editing, fromManager } });
}

export function sizeDialog(axis?: "col" | "row", index?: number): void {
  const isCol = axis === "col";
  const r = selRect();
  const sheet = state.sheet;
  const at = typeof index === "number" && Number.isInteger(index) ? index : (isCol ? r.c0 : r.r0);
  let current = isCol ? 8.43 : 15;
  try {
    current = isCol ? wasm.session_col_width_chars(sheet, at) : wasm.session_row_height_points(sheet, at);
  } catch {}
  const n = isCol ? r.c1 - r.c0 + 1 : r.r1 - r.r0 + 1;
  const span = isCol
    ? (n === 1 ? `column ${colName(r.c0)}` : `columns ${colName(r.c0)}–${colName(r.c1)}`)
    : (n === 1 ? `row ${r.r0 + 1}` : `rows ${r.r0 + 1}–${r.r1 + 1}`);
  setSheetsUi({
    modal: {
      kind: "size",
      axis: isCol ? "col" : "row",
      index: at,
      current,
      label: n > 1 ? `Applies to ${span}.` : "",
      onApply: (val) => {
        if (isCol) {
          tryEdit(() => {
            wasm.session_set_col_width_chars_range(sheet, r.c0, r.c1, val);
          });
        } else {
          tryEdit(() => {
            wasm.session_set_row_height_points_range(sheet, r.r0, r.r1, val);
          });
          invalidateGrowth();
        }
        draw();
      },
    },
  });
}

// ---- Sheet Protection ----------------------------------------------------

function protEdit(fn: () => void): boolean {
  try { fn(); return true; } catch (e) { statusError(errText(e)); return false; }
}

export function finishProtect(index: number, password: string, allowed: string): void {
  if (protEdit(() => wasm.session_protect_sheet(index, password, allowed))) {
    renderTabs();
    draw();
    status.textContent = "sheet protected — locked cells refuse edits";
  }
  canvas?.focus();
}

export function protectSheetCommand(index = state.sheet): void {
  let prot: SheetProtectionInfo | null = null;
  try { prot = JSON.parse(wasm.session_sheet_protection(index)) as SheetProtectionInfo | null; } catch {}
  if (!prot) return;
  if (!prot.on) {
    const initialAllowed = PROTECT_OPTIONS.filter(([k]) => !!prot?.allow?.[k]).map(([k]) => k).join(",");
    setSheetsUi({ modal: { kind: "protectSheet", sheetIndex: index, initialAllowed, isProtected: false } });
    return;
  }
  if (!prot.password) {
    if (protEdit(() => wasm.session_unprotect_sheet(index, ""))) {
      renderTabs();
      draw();
      status.textContent = "sheet unprotected";
    }
    return;
  }
  setSheetsUi({ modal: { kind: "unprotectSheet", sheetIndex: index } });
}

export function goalSeekDialog(): void {
  setSheetsUi({ modal: { kind: "goalSeek" } });
}

export function goalSeekCell(text: string): { error: string } | { r: number; c: number } {
  const hit = resolveGoTo(text);
  if (!hit) return { error: "Reference is not valid." };
  const b = hit.boxes[0];
  if (hit.boxes.length !== 1 || b.r0 !== b.r1 || b.c0 !== b.c1) return { error: "Reference must be to a single cell." };
  if (hit.sheet !== state.sheet) return { error: "Reference must be on the active sheet." };
  return { r: b.r0, c: b.c0 };
}

export function applyGoalSeekSolution(change: { r: number; c: number }, inputText: string): string | null {
  syncVolatileClock();
  try {
    wasm.session_set_cell(state.sheet, change.r, change.c, inputText);
    invalidateGrowth();
    draw();
    canvas?.focus();
    return null;
  } catch (e) {
    return errText(e);
  }
}

// ---- Side Panel Helpers --------------------------------------------------

export function refreshTablePanel(): void {
  setSheetsUi((s) => ({ panelTick: s.panelTick + 1 }));
}

export function togglePanel(tool: string): void {
  const cur = getSheetsUi()?.activePanel;
  if (cur === tool) closePanel();
  else openPanel(tool);
}

// ---- Pure Filter / Sort / CF / GoTo Helpers ------------------------------

export function filterSortRange(col: number): CellBox | null {
  let regions: FilterRegionEntry[] = [];
  try { regions = (JSON.parse(wasm.session_filter_regions(state.sheet)) as { regions?: FilterRegionEntry[] }).regions || []; }
  catch { return null; }
  const i = regions.findIndex((r) => col >= r.c0 && col <= r.c1);
  if (i < 0) return null;
  const region = regions[i];

  let info: FilterInfoEntry | null = null;
  try {
    const j = wasm.session_filter_info(state.sheet);
    if (j && j !== "null") info = JSON.parse(j) as FilterInfoEntry;
  } catch {}
  if (i === 0 && info) {
    return { r0: region.r0, c0: region.c0, r1: info.r1, c1: region.c1 };
  }
  let table: TableInfoEntry | null = null;
  try {
    const j = wasm.session_table_at(state.sheet, region.r0, col);
    if (j && j !== "null") table = JSON.parse(j) as TableInfoEntry;
  } catch {}
  if (!table) return null;
  return {
    r0: region.r0,
    c0: region.c0,
    r1: table.r1 - (table.totals || 0),
    c1: region.c1,
  };
}

function sortFilterColumn(col: number, asc: boolean): void {
  const s = filterSortRange(col);
  if (!s) { status.textContent = "nothing to sort"; return; }
  applySort(s, [{ col, asc }], true);
}

export function openColumnFilter(col: number, x: number, y: number): void {
  closeSheetMenu();
  let payload: FilterValuesPayload;
  try { payload = JSON.parse(wasm.session_filter_values(state.sheet, col)) as FilterValuesPayload; }
  catch { status.textContent = "could not read column values"; return; }
  const values = payload.values || [];
  setSheetsUi({
    columnFilter: {
      col,
      x,
      y,
      values,
      custom: Boolean(payload.custom),
      truncated: Boolean(payload.truncated),
      onApply: (excluded) => {
        setSheetsUi({ columnFilter: null });
        const kept = values.filter((v) => !excluded.includes(v.v)).map((v) => v.v);
        tryEdit(() => wasm.session_set_filter_values(state.sheet, col, excluded.length === 0 ? [] : kept));
        afterFilterChange();
        canvas?.focus();
      },
      onClear: () => {
        setSheetsUi({ columnFilter: null });
        tryEdit(() => wasm.session_set_filter_values(state.sheet, col, []));
        afterFilterChange();
        canvas?.focus();
      },
      onSort: (asc) => {
        setSheetsUi({ columnFilter: null });
        sortFilterColumn(col, asc);
        canvas?.focus();
      },
      onCondition: () => {
        setSheetsUi({ columnFilter: null });
        conditionDialog(col);
      },
    },
  });
}

export function cfRuleFromDesc(desc: string | null | undefined): CfRuleParsed | null {
  const d = String(desc == null ? "" : desc);
  if (d.startsWith("formula =")) return { kind: "formula", formula: d.slice("formula ".length) };
  const num = "(-?(?:\\d+\\.?\\d*|\\.\\d+)(?:[eE][-+]?\\d+)?)";
  let m: RegExpExecArray | null;
  if ((m = new RegExp(`^greater than ${num}$`).exec(d))) return { kind: "gt", a: m[1] };
  if ((m = new RegExp(`^less than ${num}$`).exec(d))) return { kind: "lt", a: m[1] };
  if ((m = new RegExp(`^equal to ${num}$`).exec(d))) return { kind: "eq", a: m[1] };
  if ((m = new RegExp(`^between ${num} and ${num}$`).exec(d))) return { kind: "between", a: m[1], b: m[2] };
  if ((m = /^text contains "([\s\S]*)"$/.exec(d))) return { kind: "contains", a: m[1] };
  if ((m = /^(top|bottom) (\d+)(%?)$/.exec(d))) return { kind: m[1] + (m[3] ? "pct" : ""), a: m[2] };
  if ((m = /^(above|below) average$/.exec(d))) return { kind: m[1] };
  if (d === "duplicated") return { kind: "duplicate" };
  if (d === "appears only once") return { kind: "unique" };
  if ((m = /^colour scale \((\d+) stops\)$/.exec(d))) {
    return { kind: Number(m[1]) >= 3 ? "colorscale3" : "colorscale" };
  }
  if (d === "data bar") return { kind: "databar" };
  return null;
}

export function sheetRef(name: string | null | undefined): string {
  const n = String(name ?? "");
  try { if (wasm && wasm.sheet_name_quoted) return wasm.sheet_name_quoted(n); } catch {}
  const plain = /^[A-Za-z_][A-Za-z0-9_]*$/.test(n)
    && !/^[A-Za-z]{1,3}\d{1,7}$/.test(n)
    && !/^(R\d*C\d*|R\d+|C\d+|R|C)$/i.test(n);
  return plain ? n : `'${n.replace(/'/g, "''")}'`;
}

export function absRef(b: CellBox): string {
  if (b.kind === "cols") return `$${colName(b.c0)}:$${colName(b.c1)}`;
  if (b.kind === "rows") return `$${b.r0 + 1}:$${b.r1 + 1}`;
  const one = (r: number, c: number) => `$${colName(c)}$${r + 1}`;
  return b.r0 === b.r1 && b.c0 === b.c1 ? one(b.r0, b.c0) : `${one(b.r0, b.c0)}:${one(b.r1, b.c1)}`;
}

export function resolveGoTo(text: string | null | undefined, depth = 0): GoToResolution | null {
  const t = (text || "").trim().replace(/^=/, "").trim();
  if (!t || depth > 4) return null;
  let sheets: string[] = [];
  try { sheets = JSON.parse(wasm.session_sheet_names()) as string[]; } catch { return null; }
  const parts: string[] = [];
  let cur = "", quoted = false;
  for (const ch of t) {
    if (ch === "'") quoted = !quoted;
    if (ch === "," && !quoted) { parts.push(cur); cur = ""; } else cur += ch;
  }
  parts.push(cur);
  let sheet: number | null = null;
  const boxes: CellBox[] = [];
  for (const raw of parts) {
    const p = raw.trim();
    if (!p) return null;
    const m = /^(?:'((?:[^']|'')+)'|([^'!]+))!(.+)$/.exec(p);
    let at = state.sheet, body = p;
    if (m) {
      const want = (m[1] !== undefined ? m[1].replace(/''/g, "'") : m[2]).toLowerCase();
      at = sheets.findIndex((n) => n.toLowerCase() === want);
      if (at < 0) return null;
      body = m[3];
    }
    let found: GoToResolution | null = null;
    const box = /^[A-Za-z$0-9:]+$/.test(body) ? (parseNameRange(body.replace(/\$/g, "")) as CellBox | null) : null;
    if (box) {
      if (box.r1 >= GOTO_MAX_ROWS || box.c1 >= GOTO_MAX_COLS) return null;
      found = { sheet: at, boxes: [box] };
    } else if (!m) {
      let names: DefinedNameEntry[] = [];
      try { names = JSON.parse(wasm.session_names()) as DefinedNameEntry[]; } catch {}
      const d = names.find((n) => (n.name || "").toLowerCase() === body.toLowerCase());
      if (!d) return null;
      found = resolveGoTo(d.refersTo, depth + 1);
    }
    if (!found) return null;
    if (sheet === null) sheet = found.sheet;
    else if (sheet !== found.sheet) return null;
    boxes.push(...found.boxes);
  }
  return sheet === null ? null : { sheet, boxes };
}

export function selectBoxes(sheet: number, boxes: CellBox[]): void {
  if (!boxes.length) return;
  if (sheet !== state.sheet) switchSheet(sheet);
  const last = boxes[boxes.length - 1];
  select(last.r0, last.c0);
  state.ranges = boxes.slice(0, -1).map((b) => ({ r0: b.r0, c0: b.c0, r1: b.r1, c1: b.c1 }));
  const kind = last.kind || "cells";
  state.selKind = kind;
  if (kind === "cols") {
    state.sel = { row: 0, col: last.c0 };
    state.anchor = { row: 0, col: last.c1 };
  } else if (kind === "rows") {
    state.sel = { row: last.r0, col: 0 };
    state.anchor = { row: last.r1, col: 0 };
  } else {
    state.sel = { row: last.r0, col: last.c0 };
    state.anchor = { row: last.r1, col: last.c1 };
  }
  draw();
}

function shownRuns(first: number, sizes: number[]): [number, number][] {
  const runs: [number, number][] = [];
  sizes.forEach((px, i) => {
    if (!(px > 0)) return;
    const at = first + i;
    const last = runs[runs.length - 1];
    if (last && last[1] + 1 === at) last[1] = at; else runs.push([at, at]);
  });
  return runs;
}

export function goToSpecialBoxes(kind: string, types: number): CellBox[] {
  const sheet = state.sheet;
  const b = usedBounds();
  const used: CellBox = { r0: 0, c0: 0, r1: b.rows - 1, c1: b.cols - 1 };
  const sel = [selRect(), ...state.ranges];
  const one = sel.length === 1 && sel[0].r0 === sel[0].r1 && sel[0].c0 === sel[0].c1;
  const scope = one ? [used] : sel;
  const boxes: CellBox[] = [];
  if (kind === "constants" || kind === "formulas" || kind === "blanks") {
    for (const r of scope) {
      boxes.push(...(JSON.parse(wasm.session_special_cells(sheet, r.r0, r.c0, r.r1, r.c1, kind, types)) as CellBox[]));
    }
  } else if (kind === "notes") {
    for (const r of scope) {
      for (const { r: row, c: col } of JSON.parse(wasm.session_comments(sheet, r.r0, r.c0, r.r1, r.c1)) as { r: number; c: number }[]) {
        boxes.push({ r0: row, c0: col, r1: row, c1: col });
      }
    }
  } else if (kind === "region") {
    let blk: CellBox | null = null;
    try { blk = JSON.parse(wasm.session_block_bounds(sheet, state.sel.row, state.sel.col)) as CellBox | null; } catch {}
    boxes.push(blk ? { r0: blk.r0, c0: blk.c0, r1: blk.r1, c1: blk.c1 }
      : { r0: state.sel.row, c0: state.sel.col, r1: state.sel.row, c1: state.sel.col });
  } else if (kind === "last") {
    boxes.push({ r0: used.r1, c0: used.c1, r1: used.r1, c1: used.c1 });
  } else if (kind === "visible") {
    for (const r of scope) {
      const rows = shownRuns(r.r0, JSON.parse(wasm.session_row_px(sheet, r.r0, r.r1 - r.r0 + 1)) as number[]);
      const cols = shownRuns(r.c0, JSON.parse(wasm.session_col_px(sheet, r.c0, r.c1 - r.c0 + 1)) as number[]);
      for (const [r0, r1] of rows) for (const [c0, c1] of cols) boxes.push({ r0, c0, r1, c1 });
    }
  }
  boxes.sort((p, q) => p.r0 - q.r0 || p.c0 - q.c0);
  if (boxes.length > 1) {
    const first = boxes.shift();
    if (first) boxes.push(first);
  }
  return boxes;
}

// ---- Context Menus & Popups ----------------------------------------------

export function closeSheetMenu(): void {
  setSheetsUi({ contextMenu: null, columnFilter: null });
}

export function openValidationMenu(): void {
  if (!validationChevron) return;
  const rect = canvas.getBoundingClientRect();
  const x = rect.left + validationChevron.x;
  const y = rect.top + validationChevron.y + validationChevron.h;
  setSheetsUi({
    contextMenu: {
      x,
      y,
      items: validationChevron.values.map((val) => ({
        label: val,
        onSelect: () => {
          closeSheetMenu();
          try { wasm.session_set_cell(state.sheet, state.sel.row, state.sel.col, val); }
          catch (e) { statusError(errText(e)); }
          draw();
        },
      })),
    },
  });
}

export function openNameBoxList(): void {
  closeSheetMenu();
  let names: (DefinedNameEntry | string)[] = [];
  try { names = (JSON.parse(wasm.session_names()) as DefinedNameEntry[]).filter((n) => !n.hidden); } catch {}
  const r = cellRef.getBoundingClientRect();
  const items: SheetsContextMenuItem[] = names.length
    ? names.map((n) => {
        const label = typeof n === "string" ? n : n.name;
        return {
          label,
          onSelect: () => { closeSheetMenu(); gotoName(label); canvas.focus(); },
        };
      })
    : [{ kind: "label", label: "No defined names yet." }];
  setSheetsUi({ contextMenu: { x: r.left, y: r.bottom + 2, items } });
}

export async function deleteSheetWithConfirm(i: number): Promise<void> {
  let names: string[] = [];
  try { names = JSON.parse(wasm.session_sheet_names()) as string[]; } catch {}
  if (i < 0 || i >= names.length) return;
  if (names.length <= 1) { void messageBox(LAST_SHEET_TEXT); return; }
  const name = names[i];
  const ok = await confirmModal(
    `Delete "${name}"?`,
    `Everything on "${name}" goes with it, and formulas that point at it will show #REF!. Undo (Ctrl+Z) brings the sheet back.`,
    "Delete sheet",
  );
  if (!ok) return;
  try {
    wasm.session_delete_sheet(i);
    if (i <= state.sheet) state.sheet = Math.max(0, state.sheet - 1);
    renderTabs();
    resetView();
  } catch (e) { statusError(errText(e)); }
}

export function sheetMenu(i: number, x: number, y: number): void {
  closeSheetMenu();
  const items: SheetsContextMenuItem[] = [
    { label: "Rename", onSelect: () => { closeSheetMenu(); setSheetsUi({ renamingSheet: i }); } },
    {
      label: "Duplicate",
      onSelect: () => {
        closeSheetMenu();
        try { const n = wasm.session_duplicate_sheet(i); switchSheet(n); renderTabs(); }
        catch (e) { statusError(errText(e)); }
      },
    },
    { kind: "separator" },
    {
      label: "Tab color",
      children: [
        ...([
          ["Red", "E53935"],
          ["Orange", "FB8C00"],
          ["Yellow", "FDD835"],
          ["Green", "43A047"],
          ["Blue", "1E88E5"],
          ["Indigo", "5E35B1"],
          ["Purple", "8E24AA"],
          ["Slate", "546E7A"],
        ] as [string, string][]).map(([name, hex]) => ({
          label: name,
          onSelect: () => {
            closeSheetMenu();
            try { wasm.session_set_tab_color(i, hex); renderTabs(); }
            catch (e) { statusError(errText(e)); }
          },
        })),
        { kind: "separator" as const },
        {
          label: "No color",
          onSelect: () => {
            closeSheetMenu();
            try { wasm.session_set_tab_color(i, ""); renderTabs(); }
            catch (e) { statusError(errText(e)); }
          },
        },
      ],
    },
    { kind: "separator" },
  ];

  let prot: boolean[] = [];
  try { prot = JSON.parse(wasm.session_sheet_protected()) as boolean[]; } catch {}
  items.push({
    label: prot[i] ? "Unprotect sheet…" : "Protect sheet…",
    onSelect: () => { closeSheetMenu(); protectSheetCommand(i); },
  });
  items.push({
    label: "Hide sheet",
    onSelect: () => {
      closeSheetMenu();
      try { wasm.session_set_sheet_visibility(i, "hidden"); renderTabs(); draw(); }
      catch (e) { status.textContent = `${e}`.replace(/^Error:\s*/, ""); }
    },
  });

  let vis: string[] = [];
  try { vis = JSON.parse(wasm.session_sheet_visibility()) as string[]; } catch {}
  let names: string[] = [];
  try { names = JSON.parse(wasm.session_sheet_names()) as string[]; } catch {}
  const hidden = names.map((n, idx) => ({ n, idx })).filter(({ idx }) => vis[idx] === "hidden");
  if (hidden.length) {
    items.push({ kind: "separator" });
    for (const { n, idx } of hidden) {
      items.push({
        label: `Unhide "${n}"`,
        onSelect: () => {
          closeSheetMenu();
          try { wasm.session_set_sheet_visibility(idx, "visible"); renderTabs(); draw(); }
          catch (e) { status.textContent = `${e}`; }
        },
      });
    }
  }
  items.push({ kind: "separator" });
  items.push({ label: "Delete", danger: true, onSelect: () => { closeSheetMenu(); void deleteSheetWithConfirm(i); } });

  setSheetsUi({ contextMenu: { x, y, items } });
}

function pasteMenuItems(): SheetsContextMenuItem[] {
  return [
    { label: "Paste", shortcut: "Ctrl+V", onSelect: () => { closeSheetMenu(); void doPaste(); } },
    {
      label: "Paste Special",
      children: [
        { label: "Values", onSelect: () => { closeSheetMenu(); doPasteMode("values"); } },
        { label: "Formulas", onSelect: () => { closeSheetMenu(); doPasteMode("formulas"); } },
        { label: "Formatting", onSelect: () => { closeSheetMenu(); doPasteMode("formats"); } },
        { label: "Transpose", onSelect: () => { closeSheetMenu(); doPasteMode("transpose"); } },
        { kind: "separator" },
        { label: "Paste Special…", onSelect: () => { closeSheetMenu(); pasteSpecialDialog(); } },
      ],
    },
  ];
}

function filterMenuItems(row: number, col: number): SheetsContextMenuItem[] {
  const entries: SheetsContextMenuItem[] = [];
  let info: FilterInfoEntry | null = null;
  try {
    const j = wasm.session_filter_info(state.sheet);
    if (j && j !== "null") info = JSON.parse(j) as FilterInfoEntry;
  } catch {}
  const inside = info && col >= info.c0 && col <= info.c1;
  if (inside && info) {
    let payload: FilterValuesPayload | null = null;
    try { payload = JSON.parse(wasm.session_filter_values(state.sheet, col)) as FilterValuesPayload; } catch {}
    const active = payload && (payload.custom || (payload.values || []).some((v) => !v.c));
    if (active) {
      let heading = "";
      try { heading = (JSON.parse(wasm.session_cells(state.sheet, info.r0, col, info.r0, col)) as CellSnapshot[])[0]?.t ?? ""; } catch {}
      entries.push({
        label: `Clear Filter From "${heading || colName(col)}"`,
        onSelect: () => {
          closeSheetMenu();
          tryEdit(() => wasm.session_set_filter_values(state.sheet, col, []));
          afterFilterChange();
        },
      });
    }
  }
  entries.push({
    label: "Filter by Selected Cell's Value",
    onSelect: () => { closeSheetMenu(); filterBySelectedValue(row, col); },
  });
  return entries;
}

function filterBySelectedValue(row: number, col: number): void {
  let info: FilterInfoEntry | null = null;
  try {
    const j = wasm.session_filter_info(state.sheet);
    if (j && j !== "null") info = JSON.parse(j) as FilterInfoEntry;
  } catch {}
  if (!info || col < info.c0 || col > info.c1) {
    let box: CellBox | null = null;
    try {
      const j = wasm.session_filter_range_for(state.sheet, row, col, row, col);
      if (j && j !== "null") box = JSON.parse(j) as CellBox;
    } catch {}
    if (!box || row <= box.r0) { status.textContent = "nothing to filter"; return; }
    const target = box;
    tryEdit(() => wasm.session_set_filter_range(state.sheet, target.r0, target.c0, target.r1, target.c1));
  }
  let shown = "";
  try { shown = (JSON.parse(wasm.session_cells(state.sheet, row, col, row, col)) as CellSnapshot[])[0]?.t ?? ""; } catch {}
  let values: FilterValueItem[] = [];
  try { values = (JSON.parse(wasm.session_filter_values(state.sheet, col)) as FilterValuesPayload).values || []; } catch {}
  const hit = values.find((v) => v.v === shown);
  if (!hit) { status.textContent = "nothing to filter"; return; }
  tryEdit(() => wasm.session_set_filter_values(state.sheet, col, [hit.v]));
  afterFilterChange();
}

export function cellMenu(x: number, y: number, _fromKeyboard = false): void {
  closeSheetMenu();
  const { row, col } = state.sel;
  let numeric = false;
  try { numeric = !!(JSON.parse(wasm.session_cells(state.sheet, row, col, row, col)) as CellSnapshot[])[0]?.n; } catch {}

  let table: TableInfoEntry | null = null;
  try { table = JSON.parse(wasm.session_table_at(state.sheet, row, col)) as TableInfoEntry | null; } catch {}

  const items: SheetsContextMenuItem[] = [
    { label: "Cut", shortcut: "Ctrl+X", onSelect: () => { closeSheetMenu(); void doCut(); } },
    { label: "Copy", shortcut: "Ctrl+C", onSelect: () => { closeSheetMenu(); void doCopy(); } },
    ...pasteMenuItems(),
    { kind: "separator" },
    { label: "Insert…", onSelect: () => { closeSheetMenu(); insertDeleteDialog(true); } },
    { label: "Delete…", onSelect: () => { closeSheetMenu(); insertDeleteDialog(false); } },
    { label: "Clear Contents", onSelect: () => { closeSheetMenu(); clearSelection(); } },
    { kind: "separator" },
    { label: "Filter", children: filterMenuItems(row, col) },
    {
      label: "Sort",
      children: [
        { label: numeric ? "Sort Smallest to Largest" : "Sort A to Z", onSelect: () => { closeSheetMenu(); sortRange(false); } },
        { label: numeric ? "Sort Largest to Smallest" : "Sort Z to A", onSelect: () => { closeSheetMenu(); sortRange(true); } },
        { label: "Custom Sort…", onSelect: () => { closeSheetMenu(); void sortDialog(); } },
      ],
    },
  ];

  if (table) {
    const tbl = table;
    items.push({
      label: "Table",
      children: [
        {
          label: "Totals Row",
          checked: tbl.totals > 0,
          onSelect: () => {
            closeSheetMenu();
            try {
              wasm.session_table_totals(state.sheet, row, col, tbl.totals === 0);
              status.textContent = tbl.totals > 0 ? "totals row hidden" : "totals row shown";
            } catch (e) { statusError(errText(e)); }
            draw();
          },
        },
        { label: "Convert to Range", onSelect: () => { closeSheetMenu(); convertTableToRange(); } },
      ],
    });
  }

  items.push({ kind: "separator" });
  const thread = readThread(row, col);
  if (isThreadedComment(thread)) {
    items.push({ label: "New Reply", onSelect: () => { closeSheetMenu(); openCommentsPane(); } });
    items.push({
      label: "Delete Comment",
      onSelect: () => {
        closeSheetMenu();
        try { wasm.session_set_comment(state.sheet, row, col, "", "", ""); }
        catch (e) { statusError(errText(e)); return; }
        refreshTablePanel();
        draw();
      },
    });
  } else if (thread) {
    items.push({ label: "Edit Note", onSelect: () => { closeSheetMenu(); editNote(); } });
    items.push({ label: "Delete Note", onSelect: () => { closeSheetMenu(); deleteNote(); } });
  } else {
    items.push({ label: "New Comment", onSelect: () => { closeSheetMenu(); openCommentsPane(); } });
    items.push({ label: "New Note", onSelect: () => { closeSheetMenu(); editNote(); } });
  }

  items.push({ kind: "separator" });
  items.push({ label: "Format Cells…", onSelect: () => { closeSheetMenu(); formatCellsDialog(); } });
  items.push({
    label: "Pick From Drop-down List…",
    onSelect: () => {
      closeSheetMenu();
      setTimeout(() => (validationChevron ? openValidationMenu() : openColumnPickList()), 0);
    },
  });
  items.push({ label: "Define Name…", onSelect: () => { closeSheetMenu(); nameDialog(); } });

  let has: HyperlinkInfo | null = null;
  try { has = JSON.parse(wasm.session_hyperlink_at(state.sheet, row, col)) as HyperlinkInfo | null; } catch {}
  if (!has || has.formula) items.push({ label: "Link…", onSelect: () => { closeSheetMenu(); hyperlinkDialog(); } });
  if (has && !has.formula) items.push({ label: "Edit Hyperlink…", onSelect: () => { closeSheetMenu(); hyperlinkDialog(); } });
  if (has) items.push({ label: "Open Hyperlink", onSelect: () => { closeSheetMenu(); followHyperlink(row, col); } });
  if (has && !has.formula) items.push({ label: "Remove Hyperlink", onSelect: () => { closeSheetMenu(); removeHyperlink(); } });

  setSheetsUi({ contextMenu: { x, y, items } });
}

export function headerMenu(axis: "col" | "row", x: number, y: number, _fromKeyboard = false): void {
  closeSheetMenu();
  const isCol = axis === "col";
  const bands = (): [number, number][] => {
    const found = selectedBands(axis);
    if (found) return found;
    const r = effectiveRange();
    return [isCol ? [r.c0, r.c1] : [r.r0, r.r1]];
  };

  const items: SheetsContextMenuItem[] = [
    { label: "Cut", shortcut: "Ctrl+X", onSelect: () => { closeSheetMenu(); void doCut(); } },
    { label: "Copy", shortcut: "Ctrl+C", onSelect: () => { closeSheetMenu(); void doCopy(); } },
    ...pasteMenuItems(),
    { kind: "separator" },
    {
      label: "Insert",
      onSelect: () => {
        closeSheetMenu();
        editBands(bands(), (lo, hi) => (isCol
          ? wasm.session_insert_columns(state.sheet, lo, hi - lo + 1)
          : wasm.session_insert_rows(state.sheet, lo, hi - lo + 1)));
      },
    },
    {
      label: "Delete",
      onSelect: () => {
        closeSheetMenu();
        editBands(bands(), (lo, hi) => (isCol
          ? wasm.session_delete_columns(state.sheet, lo, hi - lo + 1)
          : wasm.session_delete_rows(state.sheet, lo, hi - lo + 1)));
      },
    },
    { label: "Clear Contents", onSelect: () => { closeSheetMenu(); clearSelection(); } },
    { kind: "separator" },
    { label: "Format Cells…", onSelect: () => { closeSheetMenu(); formatCellsDialog(); } },
    {
      label: isCol ? "Column Width…" : "Row Height…",
      onSelect: () => {
        closeSheetMenu();
        const r = selRect();
        sizeDialog(axis, isCol ? r.c0 : r.r0);
      },
    },
    {
      label: "Hide",
      onSelect: () => {
        closeSheetMenu();
        editBands(bands(), (lo, hi) => (isCol
          ? wasm.session_hide_cols(state.sheet, lo, hi)
          : wasm.session_hide_rows(state.sheet, lo, hi)));
      },
    },
    {
      label: "Unhide",
      onSelect: () => {
        closeSheetMenu();
        editBands(bands(), (lo, hi) => (isCol
          ? wasm.session_unhide_cols(state.sheet, lo, hi)
          : wasm.session_unhide_rows(state.sheet, lo, hi)));
      },
    },
  ];
  setSheetsUi({ contextMenu: { x, y, items } });
}

export function refreshValidationPrompt(): void {
  let hint = "";
  try {
    hint = wasm ? wasm.session_validation_prompt(state.sheet, state.sel.row, state.sel.col) : "";
  } catch {}
  if (!hint || state.selKind !== "cells") { setSheetsUi({ dvPrompt: null }); return; }
  let p: ValidationPromptInfo;
  try { p = JSON.parse(hint) as ValidationPromptInfo; } catch { setSheetsUi({ dvPrompt: null }); return; }
  const x = colXAt(state.sel.col), y = rowYAt(state.sel.row);
  if (x === undefined || y === undefined || !canvas) { setSheetsUi({ dvPrompt: null }); return; }
  const rect = canvas.getBoundingClientRect();
  const z = state.zoom || 1;
  setSheetsUi({
    dvPrompt: {
      x: rect.left + x * z,
      y: rect.top + (y + rowHAt(state.sel.row)) * z + 4,
      title: p.title || "",
      text: p.text || "",
    },
  });
}
