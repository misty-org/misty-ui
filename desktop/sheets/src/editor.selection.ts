// SPDX-License-Identifier: Apache-2.0

import { chromeSlice, maybeCurrentScope } from "./scope";
import { bumpSheetsSync, setSheetsUi } from "./sheetsUiStore";
import { command as registryCommand, isRegistered, setPolicy } from "./commands";
import type { CommandPolicy } from "./commands";
import { pivotAt } from "./editor.pivot";
import { asOneUndoStep } from "./editor.formatting";
import {
  A1,
  A1_PART,
  markSaved,
  HH,
  HW,
  ROW_H,
  acEl,
  acState,
  activeEl,
  beginEdit,
  calcMode,
  canvas,
  cellFont,
  chartSel,
  cjkFontsLoaded,
  cjkFontsReady,
  cellPx,
  cellRef,
  colName,
  colWAt,
  colXAt,
  completeCellValue,
  completedValue,
  confirmModal,
  messageBox,
  messageBoxUp,
  sheetRef,
  ctx,
  draw,
  editHome,
  editMode,
  editOriginal,
  editSurface,
  effectiveRange,
  endEdit,
  ensureVisible,
  enterStep,
  errText,
  extending,
  fInput,
  filterHidden,
  filterInfo,
  fmtNum,
  formulaRefDrag,
  friendlyFormulaError,
  fscreenX,
  fscreenXEnd,
  fscreenY,
  fscreenYEnd,
  hideAutocomplete,
  inline,
  invalidateGrowth,
  isReadOnlySafe,
  lastReported,
  listeners,
  measureRowHeight,
  mergeAt,
  mirrorEdit,
  modeEl,
  needsRecalc,
  pointMode,
  readOnly,
  refSpans,
  renderTabs,
  rowHAt,
  rowYAt,
  selRect,
  selStats,
  select,
  setTip,
  sheetNameAt,
  state,
  status,
  statusError,
  switchSheet,
  updateRefSpans,
  updateSignatureTip,
  textWidth,
  usedBounds,
  wasm,
  wrap,
  holdBlock,
  releaseBlock,
  caretAnchor,
} from "./editor.core";
import { statusPref } from "./editor.statusbar";

export interface CellRange {
  r0: number;
  c0: number;
  r1: number;
  c1: number;
  kind?: "rows" | "cols" | "cells";
}

export interface SelectionSummary {
  sum: number;
  numeric: number;
  count: number;
  min: number;
  max: number;
}

export interface RawCellFormat {
  fn?: string;
  fs?: number;
  b?: boolean;
  i?: boolean;
  u?: boolean;
  st?: boolean;
  w?: boolean;
  cl?: boolean;
  al?: string;
  nf?: string;
  bg?: string;
  fc?: string;
}

export interface ToolbarStyle {
  fn: string;
  fs: string;
  b: boolean;
  i: boolean;
  u: boolean;
  st: boolean;
  ov: boolean;
  al: string;
  nf: string;
  bg: string;
  fc: string;
}

export interface ValidationAlertInfo {
  style?: string;
  title?: string;
  text: string;
  own?: boolean;
}

export interface CommitOptions {
  validated?: boolean;
  resume?: () => void;
  after?: () => void;
}

export interface SortKey {
  col: number;
  asc: boolean;
}

export interface FnToken {
  start: number;
  text: string;
}

export interface CallAtCaret {
  name: string | null;
  arg: number;
  at: number;
}

interface RangeStatsRaw {
  sum?: number;
  numeric?: number;
  count?: number;
  min: number;
  max: number;
}

interface CellItemRaw {
  r: number;
  c: number;
  t?: string;
  n?: number | boolean;
  w?: boolean;
  rot?: number;
  shrink?: boolean;
  fs?: number;
  b?: boolean;
  i?: boolean;
  fn?: string;
}

interface HyperlinkRaw {
  target?: string;
  location?: string;
}

interface ResolvedLocationRaw {
  sheet: number;
  r0: number;
  c0: number;
  r1: number;
  c1: number;
}

interface InlineEditorWithFontCache extends HTMLTextAreaElement {
  _fontKey?: string;
  _fontRaw?: RawCellFormat;
}

function isDisabledEl(node: HTMLElement): boolean {
  return "disabled" in node && Boolean((node as HTMLButtonElement).disabled);
}

export function selectionSummary(): SelectionSummary | null {
  if (!wasm) return null;
  const rs = allRanges();
  const s = rs[0];
  if (rs.length === 1 && s.r0 === s.r1 && s.c0 === s.c1) return null;
  let sum = 0, numeric = 0, count = 0, min = Infinity, max = -Infinity;
  for (const r of rs) {
    const st = JSON.parse(wasm.session_range_stats(state.sheet, r.r0, r.c0, r.r1, r.c1)) as RangeStatsRaw;
    sum += st.sum || 0; numeric += st.numeric || 0; count += st.count || 0;
    if (st.numeric) { min = Math.min(min, st.min); max = Math.max(max, st.max); }
  }
  return { sum, numeric, count, min, max };
}

export function updateStats(): void {
  const st = selectionSummary();
  if (!st) { setSheetsUi({ selStats: [] }); return; }
  const { sum, numeric, count, min, max } = st;
  const items: { label: string; value: string }[] = [];
  if (numeric > 0 && statusPref("average")) items.push({ label: "Average", value: fmtNum(sum / numeric) });
  if (statusPref("count")) items.push({ label: "Count", value: String(count) });
  if (statusPref("numericalCount")) items.push({ label: "Numerical Count", value: String(numeric) });
  if (numeric > 0 && statusPref("minimum")) items.push({ label: "Min", value: fmtNum(min) });
  if (numeric > 0 && statusPref("maximum")) items.push({ label: "Max", value: fmtNum(max) });
  if (numeric > 0 && statusPref("sum")) items.push({ label: "Sum", value: fmtNum(sum) });
  setSheetsUi({ selStats: items });
}

const UNIFORM_SCAN_CAP = 1024;

function toolbarStyle(raw: RawCellFormat): ToolbarStyle {
  return {
    fn: raw.fn || "",
    fs: raw.fs ? String(raw.fs) : "",
    b: !!raw.b,
    i: !!raw.i,
    u: !!raw.u,
    st: !!raw.st,
    ov: !!(raw.w || raw.cl),
    al: raw.al || "",
    nf: raw.nf || "",
    bg: raw.bg || "",
    fc: raw.fc || "",
  };
}

const TOOLBAR_STYLE_KEYS: ReadonlyArray<keyof ToolbarStyle> = [
  "fn", "fs", "b", "i", "u", "st", "ov", "al", "nf", "bg", "fc",
];

const NO_KEYS: ReadonlySet<keyof ToolbarStyle> = new Set();

const basePlaceholder = new Map<string, string>();

function selectionStyle(): {
  style: ToolbarStyle;
  mixed: ReadonlySet<keyof ToolbarStyle>;
  cells: number;
  scanned: boolean;
} {
  const pr = selRect();
  const headRaw = wasm.session_cell_format(state.sheet, pr.r0, pr.c0);
  const head = toolbarStyle(JSON.parse(headRaw) as RawCellFormat);
  const keys = TOOLBAR_STYLE_KEYS;
  const ranges = state.ranges.length === 0 && state.selKind === "cells"
    ? [pr]
    : allRanges();
  let cells = 0;
  for (const g of ranges) cells += (g.r1 - g.r0 + 1) * (g.c1 - g.c0 + 1);
  if (cells <= 1) return { style: head, mixed: NO_KEYS, cells, scanned: true };
  if (cells > UNIFORM_SCAN_CAP) {
    return { style: head, mixed: new Set(keys), cells, scanned: false };
  }
  const mixed = new Set<keyof ToolbarStyle>();
  scan:
  for (const g of ranges) {
    for (let row = g.r0; row <= g.r1; row++) {
      for (let col = g.c0; col <= g.c1; col++) {
        if (row === pr.r0 && col === pr.c0) continue;
        const raw = wasm.session_cell_format(state.sheet, row, col);
        if (raw === headRaw) continue;
        const s = toolbarStyle(JSON.parse(raw) as RawCellFormat);
        for (const k of keys) if (s[k] !== head[k]) mixed.add(k);
        if (mixed.size === keys.length) break scan;
      }
    }
  }
  return { style: head, mixed, cells, scanned: true };
}

const NUMFMT_LABELS: Record<string, string> = {
  "": "Automatic (General)",
  "#,##0": "Number (1,000)",
  "#,##0.00": "Number (1,000.00)",
  "$#,##0.00": "Currency ($1,000.00)",
  "_($* #,##0.00_);_($* (#,##0.00);_($* \"-\"??_);_(@_)": "Accounting",
  "0%": "Percent (10%)",
  "0.00%": "Percent (10.00%)",
  "yyyy-mm-dd": "Date (2025-01-15)",
  "d-mmm-yy": "Date (15-Jan-25)",
  "h:mm AM/PM": "Time (1:30 PM)",
  "0.00E+00": "Scientific (1.00E+03)",
  "@": "Plain text",
};

function numberFormatLabel(code: string): string {
  return NUMFMT_LABELS[code] || code || "Automatic (General)";
}

export function refreshFormulaBar(): void {
  if (state.editing) return;
  const active = activeEl();
  if (active === fInput) return;
  fInput.value = wasm.session_cell_input(state.sheet, state.sel.row, state.sel.col);
  fInput.scrollTop = 0;
  let canUndo = false, canRedo = false, undoWhat = "", redoWhat = "";
  try {
    canUndo = Boolean(wasm.session_can_undo());
    if (canUndo) undoWhat = wasm.session_undo_label() || "";
    canRedo = Boolean(wasm.session_can_redo());
    if (canRedo) redoWhat = wasm.session_redo_label() || "";
  } catch {}

  let sel: ReturnType<typeof selectionStyle>;
  try { sel = selectionStyle(); }
  catch { sel = { style: toolbarStyle({}), mixed: new Set(), cells: 1, scanned: true }; }
  const f = sel.style;
  const mixed = (k: keyof ToolbarStyle): boolean => sel.mixed.has(k);
  const tbl = currentTable();
  const piv = pivotAt(state.sel.row, state.sel.col);
  const hasChart = Boolean(chartSel);
  setSheetsUi((s) => ({
    contextual: { chart: hasChart, pivot: Boolean(piv), table: Boolean(tbl) },
    fmt: {
      ...s.fmt,
      font: mixed("fn") ? "" : f.fn,
      size: mixed("fs") ? "" : f.fs,
      bold: !mixed("b") && f.b,
      italic: !mixed("i") && f.i,
      underline: !mixed("u") && f.u,
      strike: !mixed("st") && f.st,
      align: mixed("al") ? "" : f.al,
      wrap: !mixed("ov") && Boolean(f.ov),
      clip: false,
      numfmt: mixed("nf") ? "" : f.nf,
      numfmtLabel: mixed("nf") ? "Mixed" : numberFormatLabel(f.nf),
      canUndo,
      canRedo,
      undoTip: undoWhat ? `Undo ${undoWhat} (Ctrl+Z)` : "Undo (Ctrl+Z)",
      redoTip: redoWhat ? `Redo ${redoWhat} (Ctrl+Shift+Z)` : "Redo (Ctrl+Shift+Z)",
    },
  }));
}

export function stepWithin(b: CellRange, axis: "row" | "col", back: boolean): void {
  let { row, col } = state.sel;
  const d = back ? -1 : 1;
  if (axis === "row") {
    row += d;
    if (row > b.r1) { row = b.r0; col = col + 1 > b.c1 ? b.c0 : col + 1; }
    else if (row < b.r0) { row = b.r1; col = col - 1 < b.c0 ? b.c1 : col - 1; }
  } else {
    col += d;
    if (col > b.c1) { col = b.c0; row = row + 1 > b.r1 ? b.r0 : row + 1; }
    else if (col < b.c0) { col = b.c1; row = row - 1 < b.r0 ? b.r1 : row - 1; }
  }
  state.sel = { row, col };
  ensureVisible();
  draw();
}

export function stepFrom(row: number, col: number, dr: number, dc: number): { row: number; col: number } {
  const m = mergeAt(row, col);
  if (!m) return { row: row + dr, col: col + dc };
  const fromRow = dr > 0 ? m.r1 : dr < 0 ? m.r0 : row;
  const fromCol = dc > 0 ? m.c1 : dc < 0 ? m.c0 : col;
  return { row: fromRow + dr, col: fromCol + dc };
}

function carve(g: CellRange, cut: CellRange): CellRange[] {
  const r0 = Math.max(g.r0, cut.r0), r1 = Math.min(g.r1, cut.r1);
  const c0 = Math.max(g.c0, cut.c0), c1 = Math.min(g.c1, cut.c1);
  if (r0 > r1 || c0 > c1) return [g];
  const out: CellRange[] = [];
  if (g.r0 < r0) out.push({ r0: g.r0, c0: g.c0, r1: r0 - 1, c1: g.c1 });
  if (g.c0 < c0) out.push({ r0, c0: g.c0, r1, c1: c0 - 1 });
  if (c1 < g.c1) out.push({ r0, c0: c1 + 1, r1, c1: g.c1 });
  if (r1 < g.r1) out.push({ r0: r1 + 1, c0: g.c0, r1: g.r1, c1: g.c1 });
  return out;
}

function deselectCell(row: number, col: number): boolean {
  const m = mergeAt(row, col);
  const cut: CellRange = m ? { r0: m.r0, c0: m.c0, r1: m.r1, c1: m.c1 } : { r0: row, c0: col, r1: row, c1: col };
  const within = (g: CellRange, r: number, c: number): boolean => r >= g.r0 && r <= g.r1 && c >= g.c0 && c <= g.c1;
  if (state.selKind !== "cells") return false;
  const before = allRanges();
  if (!before.some((g) => within(g, row, col))) return false;
  const left = before.flatMap((g) => carve(g, cut));
  if (!left.length) return false;
  const { row: ar, col: ac } = state.sel;
  let active = left.findLastIndex((g) => within(g, ar, ac));
  const keep = active >= 0;
  if (!keep) active = left.length - 1;
  const block = left[active];
  state.ranges = left.filter((_, i) => i !== active);
  state.selKind = "cells";
  if (keep && !(ar === block.r0 && ac === block.c0)) {
    state.sel = { row: ar, col: ac };
    state.anchor = { row: block.r1, col: block.c1 };
    holdBlock(block);
  } else {
    releaseBlock();
    state.sel = { row: block.r0, col: block.c0 };
    state.anchor = { row: block.r1, col: block.c1 };
  }
  draw();
  return true;
}

function bankable(): CellRange {
  const r = effectiveRange();
  return state.selKind === "rows" || state.selKind === "cols" ? { ...r, kind: state.selKind } : r;
}

export function selectedBands(axis: "col" | "row"): Array<[number, number]> | null {
  const kind = axis === "col" ? "cols" : "rows";
  if (state.selKind !== kind || state.ranges.some((g: CellRange) => g.kind !== kind)) return null;
  const spans: Array<[number, number]> = allRanges()
    .map((g): [number, number] => (axis === "col" ? [g.c0, g.c1] : [g.r0, g.r1]))
    .sort((a, b) => a[0] - b[0]);
  const out: Array<[number, number]> = [];
  for (const [lo, hi] of spans) {
    const last = out[out.length - 1];
    if (last && lo <= last[1]) last[1] = Math.max(last[1], hi);
    else out.push([lo, hi]);
  }
  return out;
}

export function editBands(bands: ReadonlyArray<readonly [number, number]>, fn: (lo: number, hi: number) => void): void {
  const mark = undoMark();
  tryEdit(() => {
    for (const [lo, hi] of [...bands].sort((a, b) => b[0] - a[0])) fn(lo, hi);
  });
  if (bands.length > 1 && mark >= 0) {
    try { wasm.session_group_undo_since(mark); } catch {}
  }
}

export function addRange(row: number, col: number): boolean {
  if (deselectCell(row, col)) return false;
  state.ranges = state.ranges.concat([bankable()]);
  releaseBlock();
  let r = Math.max(0, row), c = Math.max(0, col);
  const m = mergeAt(r, c);
  if (m) { r = m.r0; c = m.c0; }
  state.sel = { row: r, col: c };
  state.anchor = { row: r, col: c };
  state.selKind = "cells";
  draw();
  return true;
}

export function addColumnRange(c: number): void {
  state.ranges = state.ranges.concat([bankable()]);
  state.selKind = "cols";
  state.anchor = { row: 0, col: c };
  state.sel = { row: 0, col: c };
  endInline();
  draw();
}

export function addRowRange(r: number): void {
  state.ranges = state.ranges.concat([bankable()]);
  state.selKind = "rows";
  state.anchor = { row: r, col: 0 };
  state.sel = { row: r, col: 0 };
  endInline();
  draw();
}

export function commitToSelection(value: string, validated = false): boolean {
  value = completedValue(value);
  const r = effectiveRange();
  const anchor = { ...state.anchor };
  const sel = { ...state.sel };
  if (!commit(value, false, "user", { validated, resume: () => commitToSelection(value, true) })) return false;
  if (r.r0 === r.r1 && r.c0 === r.c1) return true;
  try {
    wasm.session_fill(state.sheet, sel.row, sel.col, sel.row, sel.col, r.r0, r.c0, r.r1, r.c1);
    state.anchor = anchor;
    state.sel = sel;
    status.textContent = `filled ${(r.r1 - r.r0 + 1) * (r.c1 - r.c0 + 1)} cells`;
  } catch (e) { statusError(errText(e)); }
  draw();
  return true;
}

export function closeFormula(value: string): string {
  if (!value.startsWith("=")) return value;
  let depth = 0;
  let quote = "";
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (quote) {
      if (ch === quote) {
        if (value[i + 1] === quote) i++;
        else quote = "";
      }
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(") depth++;
    else if (ch === ")") depth--;
  }
  let out = value;
  if (quote) out += quote;
  if (depth > 0) out += ")".repeat(depth);
  return out;
}

export const DV_DEFAULT_TEXT = "This value doesn't match the data validation restrictions defined for this cell.";

function validationAlert(alert: ValidationAlertInfo, accept: () => void): void {
  const style: "stop" | "warning" | "information" =
    alert.style === "warning" || alert.style === "information" ? alert.style : "stop";
  const text = alert.own === false ? DV_DEFAULT_TEXT : alert.text;
  const surface = editSurface;
  const icons: Record<"stop" | "warning" | "information", "error" | "warning" | "info"> = {
    stop: "error",
    warning: "warning",
    information: "info",
  };
  const buttons: Record<"stop" | "warning" | "information", "retryCancel" | "yesNoCancel" | "okCancel"> = {
    stop: "retryCancel",
    warning: "yesNoCancel",
    information: "okCancel",
  };
  messageBox(style === "warning" ? `${text}\n\nContinue?` : text, {
    title: alert.title || "",
    icon: icons[style],
    buttons: buttons[style],
    field: surface,
  }).then((answer: unknown) => {
    if (editSurface !== surface) return;
    if (answer === "yes" || answer === "ok") accept();
    else if (answer === "cancel") cancelEdit();
  });
}

export function commit(
  value: string,
  advance?: boolean,
  source = "user",
  opts: CommitOptions = {},
): boolean {
  if (messageBoxUp()) return false;
  if (source === "user") value = completedValue(value);
  value = closeFormula(value);
  const at = editHome ?? { sheet: state.sheet, row: state.sel.row, col: state.sel.col };
  if (!emit("beforeCellsChanged", {
    sheet: at.sheet,
    range: { r0: at.row, c0: at.col, r1: at.row, c1: at.col },
    value,
    source,
  })) {
    statusError("that change was refused by the application");
    if (editSurface) { editSurface.classList.add("invalid"); editSurface.focus({ preventScroll: true }); }
    return false;
  }
  if (editHome && editHome.sheet !== state.sheet) {
    switchSheet(editHome.sheet, true);
    state.sel = { row: editHome.row, col: editHome.col };
    state.anchor = { ...state.sel };
  }
  if (!value.startsWith("=") && !opts.validated) {
    let bad = "";
    try { bad = wasm.session_validation_error(state.sheet, state.sel.row, state.sel.col, value); }
    catch {}
    if (bad) {
      let alert: ValidationAlertInfo = { style: "stop", title: "", text: bad };
      try { alert = JSON.parse(bad) as ValidationAlertInfo; } catch {}
      validationAlert(alert, opts.resume || (() => {
        if (commit(value, advance, source, { ...opts, validated: true }) && opts.after) opts.after();
      }));
      return false;
    }
  }
  if (value.startsWith("=")) {
    let err = "";
    try { err = wasm.validate_formula(value); } catch {}
    if (err) {
      statusError(`Formula error: ${friendlyFormulaError(err)}`);
      if (editSurface) { editSurface.classList.add("invalid"); editSurface.focus({ preventScroll: true }); }
      return false;
    }
  }
  try {
    const mark = undoMark();
    wasm.session_set_cell(state.sheet, state.sel.row, state.sel.col, value);
    if (value.includes("\n")) {
      const fmt = JSON.parse(wasm.session_cell_format(state.sheet, state.sel.row, state.sel.col)) as RawCellFormat;
      if (!fmt.w) {
        wasm.session_toggle_wrap(state.sheet, state.sel.row, state.sel.col, state.sel.row, state.sel.col);
      }
    }
    try { wasm.session_table_autoexpand(state.sheet, state.sel.row, state.sel.col); } catch {}
    widenForEntry(mark, [{ r0: state.sel.row, c0: state.sel.col, r1: state.sel.row, c1: state.sel.col }]);
  } catch (e) {
    statusError(errText(e));
    if (editSurface) { editSurface.classList.add("invalid"); editSurface.focus({ preventScroll: true }); }
    return false;
  }
  emit("cellsChanged", {
    sheet: at.sheet,
    range: { r0: at.row, c0: at.col, r1: at.row, c1: at.col },
    value,
    source,
  });
  endEdit();
  if (advance) enterStep(false);
  else { ensureVisible(); draw(); }
  return true;
}

export function selectAll(): void {
  state.selKind = "all";
  state.ranges = [];
  state.anchor = { row: state.firstRow, col: state.firstCol };
  state.sel = { row: state.firstRow, col: state.firstCol };
  endInline();
  draw();
}

export function ctrlA(): void {
  const r = selRect();
  const covers = (r0: number, c0: number, r1: number, c1: number): boolean =>
    state.selKind === "cells" && r.r0 === r0 && r.c0 === c0 && r.r1 === r1 && r.c1 === c1;

  const selectBlock = (r0: number, c0: number, r1: number, c1: number): void => {
    const { row, col } = state.sel;
    state.selKind = "cells";
    state.ranges = [];
    state.anchor = { row: r1, col: c1 };
    if (row >= r0 && row <= r1 && col >= c0 && col <= c1 && !(row === r0 && col === c0)) {
      holdBlock({ r0, c0, r1, c1 });
    } else {
      state.sel = { row: r0, col: c0 };
    }
    endInline();
    draw();
  };

  let block: CellRange | null = null;
  if (wasm) {
    try {
      const j = wasm.session_block_bounds(state.sheet, state.sel.row, state.sel.col);
      if (j && j !== "null") block = JSON.parse(j) as CellRange;
    } catch {}
  }
  const b = usedBounds();
  const usedIsBlock =
    block && block.r0 === 0 && block.c0 === 0 &&
    block.r1 === b.rows - 1 && block.c1 === b.cols - 1;

  if (block && !covers(block.r0, block.c0, block.r1, block.c1)) {
    selectBlock(block.r0, block.c0, block.r1, block.c1);
    return;
  }
  if (!usedIsBlock && !covers(0, 0, b.rows - 1, b.cols - 1)) {
    selectBlock(0, 0, b.rows - 1, b.cols - 1);
    return;
  }
  selectAll();
}

export function selectRow(r: number, exp?: boolean): void {
  state.selKind = "rows";
  if (!exp) { state.anchor = { row: r, col: 0 }; state.ranges = []; }
  state.sel = { row: r, col: 0 };
  endInline();
  draw();
}

export function selectColumn(c: number, exp?: boolean): void {
  state.selKind = "cols";
  if (!exp) { state.anchor = { row: 0, col: c }; state.ranges = []; }
  state.sel = { row: 0, col: c };
  endInline();
  draw();
}

export function selectRowsSpan(): void {
  const r = selRect();
  state.selKind = "rows";
  state.anchor = { row: r.r0, col: 0 };
  state.sel = { row: r.r1, col: 0 };
  state.ranges = [];
  endInline();
  draw();
}

export function selectColsSpan(): void {
  const r = selRect();
  state.selKind = "cols";
  state.anchor = { row: 0, col: r.c0 };
  state.sel = { row: 0, col: r.c1 };
  state.ranges = [];
  endInline();
  draw();
}

export function allRanges(): CellRange[] {
  return state.ranges.concat([effectiveRange()]);
}

export function autofitColumn(col: number, again = false): void {
  const b = usedBounds();
  const pending: Array<[string, string]> = [];
  const items = JSON.parse(wasm.session_cells(state.sheet, 0, col, b.rows - 1, col)) as CellItemRaw[];
  const merges = JSON.parse(wasm.session_merges(state.sheet)) as CellRange[];
  const spansColumns = (row: number): boolean =>
    merges.some((m) => row >= m.r0 && row <= m.r1 && col >= m.c0 && col <= m.c1 && m.c1 > m.c0);
  let maxw = 24;
  for (const it of items) {
    if (!it.t) continue;
    if (spansColumns(it.r)) continue;
    ctx.font = cellFont(it);
    if (!again && !cjkFontsReady(ctx.font, String(it.t))) pending.push([ctx.font, String(it.t)]);
    const flat = ctx.measureText(String(it.t)).width;
    if (it.rot === 255) {
      let widest = 0;
      for (const ch of String(it.t)) widest = Math.max(widest, ctx.measureText(ch).width);
      maxw = Math.max(maxw, widest);
    } else if (it.rot) {
      const deg = it.rot <= 90 ? it.rot : it.rot - 90;
      maxw = Math.max(maxw, Math.abs(Math.cos((deg * Math.PI) / 180)) * flat + cellPx(it));
    } else {
      maxw = Math.max(maxw, flat);
    }
  }
  try { wasm.session_set_col_width(state.sheet, col, Math.ceil(maxw) + 14); }
  catch (e) { statusError(errText(e)); }
  draw();
  if (pending.length) {
    const sheet = state.sheet;
    const set = wasm.session_col_width(sheet, col);
    autofitPending.add(sheet + ":" + col);
    void Promise.all(pending.map(([font, text]) => cjkFontsLoaded(font, text))).then(() => {
      autofitPending.delete(sheet + ":" + col);
      if (state.sheet === sheet && wasm.session_col_width(sheet, col) === set) autofitColumn(col, true);
    });
  }
}

const autofitPending = new Set<string>();

const entryWidened = new Map<string, number>();

export function widenForEntry(mark: number, ranges: ReadonlyArray<CellRange>): boolean {
  if (!wasm) return false;
  const sheet = state.sheet;
  const b = usedBounds();
  let merges: CellRange[] | null = null;
  let widened = false;
  for (const rg of ranges) {
    const r1 = Math.min(rg.r1, b.rows - 1);
    const c1 = Math.min(rg.c1, b.cols - 1);
    if (r1 < rg.r0) continue;
    for (let c = rg.c0; c <= c1; c += 1) {
      const key = sheet + ":" + c;
      const cur = wasm.session_col_width(sheet, c);
      if (wasm.session_col_has_width(sheet, c) && entryWidened.get(key) !== cur) continue;
      let need = 0;
      const colCells = JSON.parse(wasm.session_cells(sheet, rg.r0, c, r1, c)) as CellItemRaw[];
      for (const it of colCells) {
        if (!it.n || !it.t || it.w || it.rot || it.shrink) continue;
        merges ??= JSON.parse(wasm.session_merges(sheet)) as CellRange[];
        if (merges.some((m) => it.r >= m.r0 && it.r <= m.r1 && c >= m.c0 && c <= m.c1 && m.c1 > m.c0)) continue;
        const tw = textWidth(cellFont(it), String(it.t));
        if (tw > cur - 8) need = Math.max(need, Math.ceil(tw) + 14);
      }
      if (need <= cur) continue;
      try { wasm.session_set_col_width(sheet, c, need); } catch { continue; }
      entryWidened.set(key, wasm.session_col_width(sheet, c));
      widened = true;
    }
  }
  if (widened && mark >= 0) {
    try { wasm.session_group_undo_since(mark); } catch {}
  }
  return widened;
}

export function undoMark(): number {
  try { return wasm.session_undo_mark(); } catch { return -1; }
}

export function autofitRow(row: number): void {
  const b = usedBounds();
  const items = JSON.parse(wasm.session_cells(state.sheet, row, 0, row, b.cols - 1)) as CellItemRaw[];
  const merges = JSON.parse(wasm.session_merges(state.sheet)) as CellRange[];
  const spansRows = (col: number): boolean =>
    merges.some((m) => row >= m.r0 && row <= m.r1 && col >= m.c0 && col <= m.c1 && m.r1 > m.r0);
  let maxh = ROW_H;
  for (const it of items) {
    if (!it.t) continue;
    if (spansRows(it.c)) continue;
    maxh = Math.max(maxh, measureRowHeight(it, colWAt(it.c)) ?? ROW_H);
  }
  try { wasm.session_set_row_height(state.sheet, row, Math.ceil(maxh)); }
  catch (e) { statusError(errText(e)); }
  draw();
}

export function parseColor(input: string | null | undefined): string | null {
  const v = String(input || "").trim().toLowerCase();
  if (!v) return null;
  const hex = v.replace(/^#/, "");
  if (/^[0-9a-f]{3}$/.test(hex)) {
    return [...hex].map((c) => c + c).join("").toUpperCase();
  }
  if (/^[0-9a-f]{6}$/.test(hex)) return hex.toUpperCase();
  const to255 = (n: number): number => Math.max(0, Math.min(255, Math.round(n)));
  const hx = (n: number): string => to255(n).toString(16).padStart(2, "0").toUpperCase();
  let m = v.match(/^rgba?\(([^)]+)\)$/);
  if (m) {
    const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number);
    if (p.length >= 3 && p.slice(0, 3).every((n) => Number.isFinite(n))) {
      return hx(p[0]) + hx(p[1]) + hx(p[2]);
    }
    return null;
  }
  m = v.match(/^hsla?\(([^)]+)\)$/);
  if (m) {
    const p = m[1].split(/[,\s/]+/).filter(Boolean);
    const h = ((parseFloat(p[0]) % 360) + 360) % 360;
    const sat = parseFloat(p[1]) / 100;
    const li = parseFloat(p[2]) / 100;
    if (![h, sat, li].every(Number.isFinite)) return null;
    const c = (1 - Math.abs(2 * li - 1)) * sat;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const mm = li - c / 2;
    const seg = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(h / 60) % 6];
    return hx((seg[0] + mm) * 255) + hx((seg[1] + mm) * 255) + hx((seg[2] + mm) * 255);
  }
  return null;
}

export function sortTarget(): CellRange {
  const s = effectiveRange();
  if (s.r0 === s.r1 && s.c0 === s.c1) {
    const b = usedBounds();
    return { r0: 0, c0: 0, r1: b.rows - 1, c1: b.cols - 1 };
  }
  return s;
}

export function looksLikeHeader(s: CellRange): boolean {
  if (s.r1 <= s.r0) return false;
  let differs = false;
  for (let c = s.c0; c <= Math.min(s.c1, s.c0 + 63); c += 1) {
    let head: CellItemRaw | undefined;
    let below: CellItemRaw | undefined;
    try {
      head = (JSON.parse(wasm.session_cells(state.sheet, s.r0, c, s.r0, c)) as CellItemRaw[])[0];
      below = (JSON.parse(wasm.session_cells(state.sheet, s.r0 + 1, c, s.r0 + 1, c)) as CellItemRaw[])[0];
    } catch { return false; }
    const headText = head && head.t && !head.n;
    const belowNumeric = below && below.n;
    if (headText && belowNumeric) differs = true;
    if (head && head.n) return false;
  }
  return differs;
}

export function currentRegion(row: number, col: number): CellRange | null {
  try {
    const j = wasm.session_block_bounds(state.sheet, row, col);
    return j && j !== "null" ? (JSON.parse(j) as CellRange) : null;
  } catch { return null; }
}

export const SORT_WARNING_TEXT =
  "Misty Sheets found data next to your selection. Since you have not selected this data, " +
  "it will not be sorted.\n\nWhat do you want to do?";
export const SORT_NOTHING_TEXT =
  "This can't be applied to the selected range. Select a single cell in a range and try again.";

export async function resolveSortTarget(): Promise<CellRange | null> {
  const s = effectiveRange();
  if (state.selKind !== "cells") return s;
  if (s.r0 === s.r1 && s.c0 === s.c1) {
    const region = currentRegion(s.r0, s.c0);
    if (!region) {
      await messageBox(SORT_NOTHING_TEXT, { icon: "warning" });
      return null;
    }
    return region;
  }
  const filledAt = (r: number, c: number): boolean => {
    try { return wasm.session_cell_input(state.sheet, r, c) !== ""; } catch { return false; }
  };
  const last = Math.min(s.r1, s.r0 + 4095);
  let beside: { row: number; col: number } | null = null;
  for (let r = s.r0; r <= last && !beside; r += 1) {
    if (s.c0 > 0 && filledAt(r, s.c0 - 1)) beside = { row: r, col: s.c0 - 1 };
    else if (s.c1 < 16383 && filledAt(r, s.c1 + 1)) beside = { row: r, col: s.c1 + 1 };
  }
  if (!beside) return s;
  const reply = await messageBox(SORT_WARNING_TEXT, {
    title: "Sort Warning",
    buttons: "sortCancel",
    choices: [["expand", "Expand the selection"], ["continue", "Continue with the current selection"]],
    choice: "expand",
  });
  if (typeof reply !== "object" || reply === null || reply.answer !== "sort") return null;
  if (reply.choice === "continue") return s;
  const region = currentRegion(state.sel.row, state.sel.col) ?? currentRegion(beside.row, beside.col);
  if (!region) return s;
  return {
    r0: Math.min(region.r0, s.r0), c0: Math.min(region.c0, s.c0),
    r1: Math.max(region.r1, s.r1), c1: Math.max(region.c1, s.c1),
  };
}

export async function sortRange(desc: boolean): Promise<void> {
  const s = await resolveSortTarget();
  if (!s) return;
  const hasHeader = looksLikeHeader(s);
  const key = Math.min(Math.max(state.sel.col, s.c0), s.c1);
  applySort(s, [{ col: key, asc: !desc }], hasHeader);
}

export function applySort(s: CellRange, keys: ReadonlyArray<SortKey>, hasHeader: boolean): void {
  const first = hasHeader ? s.r0 + 1 : s.r0;
  if (first >= s.r1) { status.textContent = "nothing to sort"; return; }
  try {
    wasm.session_sort_range_multi(
      state.sheet, first, s.c0, s.r1, s.c1,
      new Uint32Array(keys.map((k) => k.col)),
      new Uint8Array(keys.map((k) => (k.asc ? 1 : 0))),
    );
    const by = keys.map((k) => `${colName(k.col)} ${k.asc ? "A→Z" : "Z→A"}`).join(", then ");
    status.textContent = `sorted by ${by}${hasHeader ? " (header kept)" : ""}`;
  } catch (e) { statusError(errText(e)); }
  draw();
}

function dataBesideTheComparison(first: number, r1: number, c0: number, c1: number): number[] {
  const b = usedBounds();
  const outside: number[] = [];
  for (let c = 0; c < b.cols; c += 1) {
    if (c >= c0 && c <= c1) continue;
    for (let r = first; r <= r1; r += 1) {
      let text = "";
      try { text = wasm.session_cell_input(state.sheet, r, c); } catch { text = ""; }
      if (text !== "") { outside.push(c); break; }
    }
  }
  return outside;
}

export async function removeDuplicates(): Promise<void> {
  const s = sortTarget();
  const hasHeader = looksLikeHeader(s);
  const first = hasHeader ? s.r0 + 1 : s.r0;
  const beside = dataBesideTheComparison(first, s.r1, s.c0, s.c1);

  if (beside.length) {
    const names = beside.slice(0, 4).map(colName).join(", ");
    const more = beside.length > 4 ? `, and ${beside.length - 4} more` : "";
    const widen = await confirmModal(
      "There is data next to the selection",
      `Column${beside.length === 1 ? "" : "s"} ${names}${more} also hold data on these rows, and removing a ` +
        `duplicate row removes the whole row — so those values would go too. ` +
        `Compare the whole block instead, so nothing is lost?`,
      "Compare the whole block",
    );
    canvas.focus();
    if (!widen) return;
    const b = usedBounds();
    s.c0 = 0;
    s.c1 = Math.max(0, b.cols - 1);
  }

  const ok = await confirmModal(
    "Remove duplicates",
    `Compare ${colName(s.c0)}${first + 1}:${colName(s.c1)}${s.r1 + 1} and delete rows that repeat an earlier one` +
      `${hasHeader ? ", keeping the header row" : ""}. Rows below shift up.`,
    "Remove",
  );
  canvas.focus();
  if (!ok) return;
  try {
    const n = wasm.session_remove_duplicates(state.sheet, first, s.c0, s.r1, s.c1);
    status.textContent = n ? `removed ${n} duplicate ${n === 1 ? "row" : "rows"}` : "no duplicates found";
  } catch (e) { statusError(errText(e)); }
  draw();
}

export function toggleFilter(): void {
  if (!wasm) return;
  if (filterInfo) {
    tryEdit(() => wasm.session_clear_filter(state.sheet));
    status.textContent = "filter removed";
  } else {
    const r = effectiveRange();
    let box: CellRange | null = null;
    try {
      const j = wasm.session_filter_range_for(state.sheet, r.r0, r.c0, r.r1, r.c1);
      if (j && j !== "null") box = JSON.parse(j) as CellRange;
    } catch {}
    if (!box) { status.textContent = "nothing to filter"; return; }
    const filterBox = box;
    tryEdit(() => wasm.session_set_filter_range(state.sheet, filterBox.r0, filterBox.c0, filterBox.r1, filterBox.c1));
    status.textContent = "filter on — click a header button to filter a column";
  }
}

export function afterFilterChange(): void {
  const n = filterHidden;
  status.textContent = n ? `filtered — ${n} row${n === 1 ? "" : "s"} hidden` : "filter cleared";
}

export interface TableInfo {
  r0: number;
  c0: number;
  r1: number;
  c1: number;
  name?: string;
  style?: string;
  stripes?: boolean;
  colStripes?: boolean;
  firstCol?: boolean;
  lastCol?: boolean;
  [key: string]: unknown;
}

export function currentTable(): TableInfo | null {
  try {
    return JSON.parse(wasm.session_table_at(state.sheet, state.sel.row, state.sel.col)) as TableInfo | null;
  } catch { return null; }
}

export type EditorEventHandler = (event: Record<string, unknown> & { preventDefault: () => void }) => unknown;

export function on(name: string, handler: EditorEventHandler): () => void {
  let set = listeners.get(name);
  if (!set) {
    set = new Set();
    listeners.set(name, set);
  }
  set.add(handler);
  return () => off(name, handler);
}

export function off(name: string, handler: EditorEventHandler): void {
  listeners.get(name)?.delete(handler);
}

export function emit(name: string, detail: Record<string, unknown>): boolean {
  const set = listeners.get(name);
  if (!set || !set.size) return true;
  let prevented = false;
  const event = { ...detail, preventDefault: () => { prevented = true; } };
  const asksPermission = name.startsWith("before");
  for (const handler of [...set]) {
    try {
      if (handler(event) === false) prevented = true;
    } catch (err) {
      console.error(`[misty-sheets] ${name} listener threw`, err);
      if (asksPermission) {
        prevented = true;
      } else {
        statusError(`the application's ${name} handler failed — it may not have saved this change`);
      }
    }
  }
  return !prevented;
}

export function emitStateEvents(): void {
  const r = selRect();
  const selection = `${state.sheet}:${r.r0},${r.c0},${r.r1},${r.c1}`;
  if (selection !== lastReported.selection) {
    lastReported.selection = selection;
    emit("selectionChanged", {
      sheet: state.sheet,
      range: { ...r },
      activeCell: { row: state.sel.row, col: state.sel.col },
    });
  }
  const calc = `${calcMode()}:${needsRecalc()}`;
  if (calc !== lastReported.calc) {
    lastReported.calc = calc;
    emit("calculationChanged", { mode: calcMode(), needsRecalculation: needsRecalc() });
  }
  let undo = "";
  try { undo = `${wasm.session_can_undo()}:${wasm.session_can_redo()}`; } catch {}
  if (undo !== lastReported.undo) {
    lastReported.undo = undo;
    emit("undoStateChanged", {
      canUndo: undo.startsWith("true"),
      canRedo: undo.endsWith("true"),
    });
  }
}

export function commandId(path: string, label: string): string {
  const slug = String(label)
    .replace(/[…\u2026]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return path ? `${path}.${slug}` : slug;
}

export function commandPolicy(id: string): CommandPolicy {
  return { hidden: readOnly() && !isReadOnlySafe(id) };
}

export function initCommandPolicy(): void {
  setPolicy(commandPolicy);
}

export function runCommand(id: string): boolean {
  const key = String(id);
  if (!isRegistered(key)) {
    throw new Error(`unknown Misty Sheets command "${key}" — listCommands() has the ids this build has`);
  }
  const p = commandPolicy(key);
  if (p.hidden) throw new Error(`the command "${key}" is not available in this mode`);
  const c = registryCommand(key);
  if (!c || c.hidden()) throw new Error(`the command "${key}" is not available for this document`);
  c.run();
  return true;
}

export function applyCommandRules(): void {
  setPolicy(commandPolicy);
  bumpSheetsSync();
  document.dispatchEvent(new Event("misty-sheets:command-rules"));
}

export function followHyperlink(row: number, col: number): boolean {
  let link: HyperlinkRaw | null = null;
  try { link = JSON.parse(wasm.session_hyperlink_at(state.sheet, row, col)) as HyperlinkRaw | null; } catch {}
  if (!link) return false;
  if (link.target) return openLinkTarget(link.location ? `${link.target}#${link.location}` : link.target);
  if (link.location) return goToLinkLocation(link.location);
  return false;
}

export function safeLinkUrl(target: string | null | undefined): string | null {
  const text = String(target ?? "").trim();
  let url: URL;
  try { url = new URL(text); } catch { return null; }
  return ["http:", "https:", "mailto:"].includes(url.protocol) ? url.href : null;
}

function openLinkTarget(target: string): boolean {
  const url = safeLinkUrl(target);
  if (!url) {
    void messageBox("Cannot open the specified file.");
    return false;
  }
  window.open(url, "_blank", "noopener,noreferrer");
  return true;
}

export function goToLinkLocation(text: string): boolean {
  let place: ResolvedLocationRaw | null = null;
  try { place = JSON.parse(wasm.session_resolve_location(state.sheet, text)) as ResolvedLocationRaw | null; } catch {}
  if (!place) {
    void messageBox("Reference isn't valid.");
    return false;
  }
  if (place.sheet !== state.sheet) switchSheet(place.sheet);
  select(place.r0, place.c0);
  if (place.r1 !== place.r0 || place.c1 !== place.c0) {
    state.anchor = { row: place.r1, col: place.c1 };
  }
  ensureVisible(place.r0, place.c0);
  updateNameBox();
  draw();
  return true;
}

export function autoSum(fn = "SUM"): void {
  const r = effectiveRange();
  if (r.r1 > r.r0 || r.c1 > r.c0) {
    tryEdit(() => {
      for (let c = r.c0; c <= r.c1; c++) {
        wasm.session_set_cell(state.sheet, r.r1 + 1, c,
          `=${fn}(${A1(r.r0, c)}:${A1(r.r1, c)})`);
      }
    });
    select(r.r1 + 1, r.c0);
    return;
  }
  const { row, col } = state.sel;
  const numeric = (rr: number, cc: number): boolean => {
    try {
      const j = JSON.parse(wasm.session_cells(state.sheet, rr, cc, rr, cc)) as CellItemRaw[];
      return j.length > 0 && j[0].n === 1;
    } catch { return false; }
  };
  const runUp = (): [number, number] | null => {
    let rr = row - 1;
    while (rr >= 0 && !numeric(rr, col)) rr--;
    if (rr < 0) return null;
    const end = rr;
    while (rr > 0 && numeric(rr - 1, col)) rr--;
    return [rr, end];
  };
  const runLeft = (): [number, number] | null => {
    let cc = col - 1;
    while (cc >= 0 && !numeric(row, cc)) cc--;
    if (cc < 0) return null;
    const end = cc;
    while (cc > 0 && numeric(row, cc - 1)) cc--;
    return [cc, end];
  };
  const up = runUp();
  if (up) {
    tryEdit(() => wasm.session_set_cell(state.sheet, row, col,
      `=${fn}(${A1(up[0], col)}:${A1(up[1], col)})`));
    return;
  }
  const left = runLeft();
  if (left) {
    tryEdit(() => wasm.session_set_cell(state.sheet, row, col,
      `=${fn}(${A1(row, left[0])}:${A1(row, left[1])})`));
    return;
  }
  status.textContent = "nothing above or to the left to total";
}

export function clearSelection(): void {
  asOneUndoStep(allRanges(), (s) => wasm.session_clear_contents(state.sheet, s.r0, s.c0, s.r1, s.c1));
  draw();
}

export function doUndo(): void {
  try {
    wasm.session_undo();
  } catch (e) {
    statusError(errText(e));
  }
  renderTabs();
  draw();
}

export function doRedo(): void {
  try {
    wasm.session_redo();
  } catch (e) {
    statusError(errText(e));
  }
  renderTabs();
  draw();
}

export function placeImeHost(): void {
  const m = mergeAt(state.sel.row, state.sel.col);
  const row = m ? m.r0 : state.sel.row;
  const col = m ? m.c0 : state.sel.col;
  const x = m ? fscreenX(m.c0) : colXAt(col) ?? fscreenX(col);
  const y = m ? fscreenY(m.r0) : rowYAt(row) ?? fscreenY(row);
  const f = state.freeze || { fc: 0, fr: 0, bodyX0: HW, bodyY0: HH };
  const z = state.zoom;
  const l = Math.max(col < f.fc ? HW : f.bodyX0, x) * z + "px";
  const t = Math.max(row < f.fr ? HH : f.bodyY0, y) * z + "px";
  if (inline.style.left !== l) inline.style.left = l;
  if (inline.style.top !== t) inline.style.top = t;
}

export function positionInline(): void {
  const m = mergeAt(state.sel.row, state.sel.col);
  const row = m ? m.r0 : state.sel.row;
  const col = m ? m.c0 : state.sel.col;
  const x = m ? fscreenX(m.c0) : colXAt(col) ?? fscreenX(col);
  const y = m ? fscreenY(m.r0) : rowYAt(row) ?? fscreenY(row);
  const x1 = m ? fscreenXEnd(m.c1) : x + colWAt(col);
  const y1 = m ? fscreenYEnd(m.r1) : y + rowHAt(row);
  const f = state.freeze || { fc: 0, fr: 0, bodyX0: HW, bodyY0: HH };
  const rect = wrap.getBoundingClientRect();
  const z = state.zoom;
  const loX = col < f.fc ? HW : f.bodyX0, hiX = m && m.c1 < f.fc ? f.bodyX0 : rect.width / z;
  const loY = row < f.fr ? HH : f.bodyY0, hiY = m && m.r1 < f.fr ? f.bodyY0 : rect.height / z;
  const left = Math.max(loX, x), top = Math.max(loY, y);
  inline.style.left = left * z + "px";
  inline.style.top = top * z + "px";
  const inlineBox = inline as InlineEditorWithFontCache;
  const key = `${state.sheet}:${row}:${col}`;
  if (inlineBox._fontKey !== key) {
    let raw: RawCellFormat = {};
    try { raw = (JSON.parse(wasm.session_cell_format(state.sheet, row, col)) as RawCellFormat | null) || {}; } catch {}
    inlineBox._fontKey = key;
    inlineBox._fontRaw = raw;
  }
  const fr = inlineBox._fontRaw ?? {};
  inline.style.font = `${fr.i ? "italic " : ""}${fr.b ? "600 " : ""}${cellPx(fr) * z}px ${cellFont(fr).replace(/^.*?\d+(\.\d+)?px /, "")}`;
  inline.style.lineHeight = "1.35";
  const cellW = Math.max(0, Math.min(x1, hiX) - left) * z;
  inline.style.width = cellW + "px";
  const need = inline.scrollWidth + 6;
  const room = Math.max(cellW, (hiX - left) * z);
  inline.style.width = Math.min(Math.max(cellW, need), room) + "px";
  if (need <= room) inline.scrollLeft = 0;
  const boxH = Math.max(0, Math.min(y1, hiY) - top) * z;
  inline.style.height = boxH + "px";
  if (inline.value.includes("\n")) {
    inline.style.height = Math.max(boxH, Math.min(inline.scrollHeight, 400)) + "px";
  }
}

export function startInline(initial?: string, caretAtEnd = false): void {
  beginEdit(inline, initial, caretAtEnd);
  if (initial !== undefined && initial !== "") completeCellValue(inline);
}

export function endInline(): void {
  endEdit();
}

export function cycleAnchors(): boolean {
  if (!editSurface) return false;
  const pos = editSurface.selectionStart ?? 0;
  const span = refSpans.find((r: { s: number; e: number }) => pos >= r.s && pos <= r.e);
  if (!span) return false;
  const text = editSurface.value;
  const piece = text.slice(span.s, span.e);
  const bang = piece.lastIndexOf("!");
  const head = bang >= 0 ? piece.slice(0, bang + 1) : "";
  const parts = (bang >= 0 ? piece.slice(bang + 1) : piece).split(":");
  const first = A1_PART.exec(parts[0]);
  if (!first) return false;
  const current = first[1] && first[3] ? 1 : first[3] ? 2 : first[1] ? 3 : 0;
  const next = (current + 1) % 4;
  const colAbs = next === 1 || next === 3 ? "$" : "";
  const rowAbs = next === 1 || next === 2 ? "$" : "";
  const rewritten = parts
    .map((p: string) => {
      const m = A1_PART.exec(p);
      return m ? `${colAbs}${m[2]}${rowAbs}${m[4]}` : p;
    })
    .join(":");
  editSurface.value = text.slice(0, span.s) + head + rewritten + text.slice(span.e);
  const caret = span.s + head.length + rewritten.length;
  editSurface.setSelectionRange(caret, caret);
  mirrorEdit();
  updateRefSpans();
  return true;
}

export function cancelEdit(): void {
  if (editHome && editHome.sheet !== state.sheet) {
    switchSheet(editHome.sheet, true);
    state.sel = { row: editHome.row, col: editHome.col };
    state.anchor = { ...state.sel };
  }
  if (editSurface) editSurface.value = editOriginal;
  endEdit();
  clearStatusError();
  if (wasm) refreshFormulaBar();
}

export function clearStatusError(): void {
  const err = status.querySelector(".err");
  if (err) status.textContent = "";
}

function dropStaleStatusError(): void {
  const err = status.querySelector<HTMLElement>(".err");
  if (!err || editSurface) return;
  const here = `${state.sheet}:${state.sel.row}:${state.sel.col}`;
  if (!err.dataset.at) err.dataset.at = here;
  else if (err.dataset.at !== here) clearStatusError();
}

export function updateCellMode(): void {
  if (!modeEl) return;
  let mode = "Ready";
  if (editSurface) mode = pointMode || formulaRefDrag ? "Point" : editMode;
  else if (readOnly()) mode = "Read-only";
  else if (needsRecalc()) mode = "Calculate";
  if (modeEl.textContent !== mode) modeEl.textContent = mode;
  const scope = maybeCurrentScope();
  if (scope) chromeSlice.set(scope, { cellMode: mode });
}

export function updateNameBox(): void {
  dropStaleStatusError();
  if (activeEl() === cellRef) return;
  const r = selRect();
  const rows = r.r1 - r.r0 + 1, cols = r.c1 - r.c0 + 1;
  if ((state.dragging || formulaRefDrag || extending) && (rows > 1 || cols > 1)) {
    cellRef.value = `${rows}R x ${cols}C`;
  } else {
    cellRef.value = A1(state.sel.row, state.sel.col);
  }
}

export function inStringLiteral(before: string): boolean {
  let inStr = false;
  for (let i = 0; i < before.length; i++) {
    if (before[i] === '"') {
      if (inStr && before[i + 1] === '"') { i++; continue; }
      inStr = !inStr;
    }
  }
  return inStr;
}

export function currentFnToken(): FnToken | null {
  if (!editSurface) return null;
  const val = editSurface.value, pos = editSurface.selectionStart ?? 0;
  if (!val.startsWith("=")) return null;
  const before = val.slice(0, pos);
  if (inStringLiteral(before)) return null;
  const m = before.match(/([A-Za-z_\\][A-Za-z0-9._\\]*)$/);
  if (!m) return null;
  const prev = before[before.length - m[1].length - 1];
  if (prev !== undefined && !"=+-*/^(,:&<>% ".includes(prev)) return null;
  return { start: pos - m[1].length, text: m[1] };
}

export function renderAutocomplete(): void {
  const ac = acState;
  if (!ac) {
    setSheetsUi({ acMenu: null });
    return;
  }
  const a = caretAnchor(editSurface, ac.start);
  setSheetsUi({
    acMenu: {
      x: Math.max(4, Math.min(a.left, window.innerWidth - 260)),
      y: a.top + 2,
      matches: ac.matches.slice(),
      idx: ac.idx,
      onPick: (name) => {
        const idx = ac.matches.findIndex((m: { n: string }) => m.n === name);
        if (idx >= 0) ac.idx = idx;
        acceptAutocomplete();
      },
    },
  });
}

export function callAtCaret(): CallAtCaret | null {
  if (!editSurface) return null;
  const val = editSurface.value;
  if (!val.startsWith("=")) return null;
  const upto = val.slice(0, editSurface.selectionStart ?? 0);
  const stack: CallAtCaret[] = [];
  let i = 0;
  while (i < upto.length) {
    const c = upto[i];
    if (c === '"') {
      i += 1;
      while (i < upto.length) {
        if (upto[i] === '"') {
          if (upto[i + 1] === '"') { i += 2; continue; }
          i += 1;
          break;
        }
        i += 1;
      }
      continue;
    }
    if (c === "(") {
      const name = /([A-Za-z][A-Za-z0-9.]*)$/.exec(upto.slice(0, i));
      stack.push({ name: name ? name[1].toUpperCase() : null, arg: 0, at: name ? i - name[1].length : i });
    } else if (c === ")") {
      stack.pop();
    } else if (c === "," && stack.length) {
      stack[stack.length - 1].arg += 1;
    }
    i += 1;
  }
  for (let s = stack.length - 1; s >= 0; s -= 1) {
    if (stack[s].name) return stack[s];
  }
  return null;
}

export function acceptAutocomplete(): void {
  if (!acState || !editSurface) return;
  const pick = acState.matches[acState.idx];
  const name = pick.n;
  const open = !pick.kind || pick.kind === "function" ? "(" : "";
  const val = editSurface.value, pos = editSurface.selectionStart ?? 0;
  editSurface.value = val.slice(0, acState.start) + name + open + val.slice(pos);
  const caret = acState.start + name.length + open.length;
  editSurface.setSelectionRange(caret, caret);
  hideAutocomplete();
  editSurface.focus();
  mirrorEdit();
  updateSignatureTip();
}

export function refAcceptable(): boolean {
  if (!editSurface || !editSurface.value.startsWith("=")) return false;
  const raw = editSurface.value.slice(0, editSurface.selectionStart ?? 0);
  if (inStringLiteral(raw)) return false;
  const before = raw.trimEnd();
  if (before === "=") return true;
  return "=+-*/^(,:&<>% ".includes(before[before.length - 1]);
}

export function insertRef(text: string): void {
  if (!editSurface) return;
  if (editHome && editHome.sheet !== state.sheet) {
    const name = sheetNameAt(state.sheet) || "";
    text = `${sheetRef(name)}!${text}`;
  }
  const pending = formulaRefDrag ?? pointMode;
  const val = editSurface.value;
  const start = pending ? pending.start : (editSurface.selectionStart ?? 0);
  const end = pending ? pending.end : (editSurface.selectionStart ?? 0);
  editSurface.value = val.slice(0, start) + text + val.slice(end);
  const caret = start + text.length;
  if (pending) { pending.end = caret; editSurface.setSelectionRange(caret, caret); }
  else editSurface.setSelectionRange(caret, caret);
  mirrorEdit();
  updateRefSpans();
}

export function excelSerialNow(): number {
  const now = new Date();
  const local = now.getTime() - now.getTimezoneOffset() * 60_000;
  return local / 86_400_000 + 25569;
}

export function syncVolatileClock(): void {
  try { wasm.session_set_volatile(excelSerialNow(), Date.now() % 9007199254740991); }
  catch { }
}

const REFUSALS: Record<string, string> = {
  "SHEETS-TXN-0003": "Misty Sheets can't insert new cells because it would push non-empty cells off the end of the worksheet. " +
    "These non-empty cells might appear empty but have blank values, some formatting, or a formula. " +
    "Delete enough rows or columns to make room for what you want to insert and then try again.",
  "SHEETS-TXN-0004": "We can't do that to a merged cell.",
  "SHEETS-TXN-0005": "This won't work because it would move cells in a table on your worksheet.",
  "SHEETS-TXN-0006": "We can't make this change for the selected cells because it will affect a PivotTable. " +
    "Use the field list to change the report. If you are trying to insert or delete cells, move the PivotTable and try again.",
};

export function refuseEdit(text: string): void {
  const code = Object.keys(REFUSALS).find((c) => String(text).includes(c));
  if (code) void messageBox(REFUSALS[code]);
  else statusError(text);
}

export function tryEdit(fn: () => void): void {
  syncVolatileClock();
  try { fn(); } catch (e) { refuseEdit(errText(e)); }
  invalidateGrowth();
  draw();
}

export function insertLines(): void {
  const r = effectiveRange();
  const rn = r.r1 - r.r0 + 1, cn = r.c1 - r.c0 + 1;
  if (state.selKind === "cols") tryEdit(() => wasm.session_insert_columns(state.sheet, r.c0, cn));
  else tryEdit(() => wasm.session_insert_rows(state.sheet, r.r0, rn));
}

export function deleteLines(): void {
  const r = effectiveRange();
  const rn = r.r1 - r.r0 + 1, cn = r.c1 - r.c0 + 1;
  if (state.selKind === "cols") tryEdit(() => wasm.session_delete_columns(state.sheet, r.c0, cn));
  else tryEdit(() => wasm.session_delete_rows(state.sheet, r.r0, rn));
}

export function fillWithin(dir: "down" | "right"): void {
  const s = effectiveRange();
  const src = dir === "down"
    ? { r0: s.r0, c0: s.c0, r1: s.r0, c1: s.c1 }
    : { r0: s.r0, c0: s.c0, r1: s.r1, c1: s.c0 };
  if ((dir === "down" && s.r1 <= s.r0) || (dir === "right" && s.c1 <= s.c0)) {
    status.textContent = "select the cells to fill";
    return;
  }
  try {
    wasm.session_fill(state.sheet, src.r0, src.c0, src.r1, src.c1, s.r0, s.c0, s.r1, s.c1);
    status.textContent = dir === "down" ? "filled down" : "filled right";
  } catch (e) { statusError(errText(e)); }
  draw();
}

export function autofillToNeighbour(): void {
  const s = effectiveRange();
  const probe = s.c0 > 0 ? s.c0 - 1 : s.c1 + 1;
  let end = s.r1;
  try {
    const edge = JSON.parse(wasm.session_edge(state.sheet, s.r1, probe, 1, 0)) as { row: number };
    end = Math.max(end, edge.row);
  } catch {}
  if (end <= s.r1) { status.textContent = "nothing to fill alongside"; return; }
  try {
    wasm.session_fill(state.sheet, s.r0, s.c0, s.r1, s.c1, s.r0, s.c0, end, s.c1);
    status.textContent = `filled to row ${end + 1}`;
  } catch (e) { statusError(errText(e)); }
  draw();
}

export function seed(): void {
  wasm.session_clear_history();
  markSaved();
  select(0, 0);
}
