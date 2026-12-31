// SPDX-License-Identifier: Apache-2.0

// Selection, editing, the formula bar, autofill and the command registry.
//
// Split out of the single `editor.js`. The shared state
// stays in `editor.js` and is imported here as a live binding: every
// function below only *reads* it, which is what made the move safe to do
// without touching a single body.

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

/// The selection's statistics, or `null` for a single cell — which Excel's bar
/// says nothing about. Shared by the bar and the values column of Customize
/// Status Bar, so the two cannot disagree.
export function selectionSummary(): SelectionSummary | null {
  if (!wasm) return null;
  const rs = allRanges();
  const s = rs[0];
  if (rs.length === 1 && s.r0 === s.r1 && s.c0 === s.c1) return null;
  // Fold the per-range stats together (disjoint Ctrl+click ranges; overlaps,
  // which Excel also double-counts, are rare).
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

// --- What the whole selection carries, not just its corner -----------------

// How many cells the toolbar will read before it answers "indeterminate"
// instead of an answer it has not checked.
//
// This is a per-*frame* budget, not a per-click one: `refreshFormulaBar` runs
// from `draw()`, which the copy marquee re-runs every animation frame and a
// drag-select re-runs on every mouse move. 1024 is a 32x32 block — larger than
// the selections people make by hand to format something, and ~1 ms of engine
// calls in the worst case (a uniform 1024-cell block, where every cell must be
// read before "uniform" can be claimed). The two cheap paths below mean the
// worst case is rare: an identical serialization is compared as a string
// without parsing, and a selection that has already disagreed about everything
// stops early.
//
// Past the cap the answer is "not checked", rendered exactly like "mixed" —
// blank boxes, unpressed toggles. Reporting the top-left cell for a range it
// was never compared against is the defect this replaces, and a sampled answer
// would be the same lie with more steps. Whole-row / -column /
// select-all selections are clipped to `usedBounds()` by `effectiveRange()`,
// so on an ordinary sheet they are usually under the cap and do get checked.
const UNIFORM_SCAN_CAP = 1024;

// The toolbar-visible slice of `session_cell_format`, flattened so two cells
// can be compared field by field with `!==`. Keys are the engine's short ones
// (`fn` font name, `fs` size, `nf` number format, `bg` fill, `fc` text colour)
// plus `ov`, which is the *button's* state: #tb-wrap lights for wrap or clip.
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

// The placeholders the markup ships ("Default" / "11"), captured before the
// first time a mixed selection overwrites them.
const basePlaceholder = new Map<string, string>();

// The formatting every selected cell agrees on, plus the set of properties they
// do not. `style` is the representative (top-left) cell's — valid only for the
// keys absent from `mixed`.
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
  // `allRanges()` is exactly the set of cells a toolbar command would write
  // (`formatSel` iterates it), so the toolbar describes what it would change.
  // A plain single-block selection is that set already, and taking it directly
  // keeps the common case off `effectiveRange` → `usedBounds`, which is an
  // engine call this runs on every frame of a drag.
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
        // An identical serialization is identical formatting: the engine emits
        // these keys in a fixed order and only when set, so the uniform case
        // costs one string compare and no parse. The converse does not hold —
        // `qp` and the border edges are in the same string and the toolbar does
        // not mirror them — so a *differing* string still has to be compared
        // field by field rather than declared mixed.
        if (raw === headRaw) continue;
        const s = toolbarStyle(JSON.parse(raw) as RawCellFormat);
        for (const k of keys) if (s[k] !== head[k]) mixed.add(k);
        // Nothing left to learn; the rest of the range cannot change the answer.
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
  // Leave from the edge facing the way we are going, so the landing cell is the
  // first one outside the merge rather than one still inside it.
  const fromRow = dr > 0 ? m.r1 : dr < 0 ? m.r0 : row;
  const fromCol = dc > 0 ? m.c1 : dc < 0 ? m.c0 : col;
  return { row: fromRow + dr, col: fromCol + dc };
}

/// `g` with the rectangle `cut` taken out, as up to four rectangles: the rows
/// above and below the cut across `g`'s full width, then what is left beside
/// it on the cut's own rows.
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

/// Excel 365's Ctrl+click on a selected cell: that cell — and only that cell —
/// leaves the selection. Microsoft: "While pressing the Ctrl key,
/// you can click … to deselect any cells … within a selection." The editor
/// used to drop the whole banked range the cell was in, and inside the active
/// range it banked a duplicate rather than deselecting anything.
///
/// Returns false, changing nothing, when the cell is not selected or when it is
/// all that is selected (a selection cannot be empty). The active cell stays
/// put if it is still selected; otherwise it moves to the top-left of the last
/// range left, which becomes the active one. [Excel's choice of the new active
/// cell is not documented; this keeps it inside what the selection shows.]
function deselectCell(row: number, col: number): boolean {
  const m = mergeAt(row, col);
  const cut: CellRange = m ? { r0: m.r0, c0: m.c0, r1: m.r1, c1: m.c1 } : { r0: row, c0: col, r1: row, c1: col };
  const within = (g: CellRange, r: number, c: number): boolean => r >= g.r0 && r <= g.r1 && c >= g.c0 && c <= g.c1;
  // Whole-row and whole-column selections are left to the banking path: their
  // extent follows the used area, which a carved rectangle would freeze.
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

/// The active range as it is banked by a Ctrl+click. A whole row or column
/// band keeps its kind: its rectangle alone cannot say so — a band
/// is stored to the used area's edge, the same shape a cell range across the
/// table has — and the header menu needs to know whether every selected range
/// is a band its verbs can act on. Cell ranges stay plain rectangles.
function bankable(): CellRange {
  const r = effectiveRange();
  return state.selKind === "rows" || state.selKind === "cols" ? { ...r, kind: state.selKind } : r;
}

/// The selected bands along `axis` ("col" or "row") as `[lo, hi]` spans, or
/// null when the selection is not made only of such bands.
///
/// A header right-click keeps the selection only when this answers:
/// the header menu's verbs act on whole rows or columns, so a selection that
/// mixes in a cell range is not one they can act on, and collapses as before.
/// Overlapping spans are merged; adjacent ones stay separate, since each is
/// an area an Insert adds before.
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

/// Apply `fn(lo, hi)` to every band as one undo step.
///
/// Last band first, so an insert or delete never shifts a band still to come.
/// Folded with `session_group_undo_since`: Excel deletes a non-adjacent
/// column selection as one action, and one Ctrl+Z brings every band back.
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
  // Ctrl+clicking a cell that is already selected *removes* it, as in Excel —
  // otherwise a mis-click into a multi-range selection could only be undone by
  // starting the whole selection again.
  if (deselectCell(row, col)) return false;
  state.ranges = state.ranges.concat([bankable()]);
  // A held block (Ctrl+A, an Enter walk) *is* the active range until now; left
  // in place it would go on answering `selRect` for the fresh cell below.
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

// Excel's Ctrl+Enter: the entry lands in every selected cell at once, and the
// selection survives it. Relative references adjust per cell exactly as a fill
// would — typing `=A1*2` across B1:B3 gives `=A2*2` in B2, not three copies of
// the first — which is why this goes through `session_fill` rather than writing
// the same text N times. One engine call is also one undo step: N writes would
// need N presses of Ctrl+Z to take back a single gesture.
//
// It routes through `commit` first so the entry meets the same validation rule
// and formula guard as any other typed value. A refused entry fills nothing.
export function commitToSelection(value: string, validated = false): boolean {
  // Before `commit` sees it: every cell of the fill takes the AutoComplete
  // entry's own case, not only the active one.
  value = completedValue(value);
  const r = effectiveRange();
  // Captured before committing, because commit moves the selection and the
  // block being filled is the one that was selected when the user pressed.
  const anchor = { ...state.anchor };
  const sel = { ...state.sel };
  // A data-validation alert answered Yes / OK comes back here, so the fill
  // still happens.
  if (!commit(value, false, "user", { validated, resume: () => commitToSelection(value, true) })) return false;
  if (r.r0 === r.r1 && r.c0 === r.c1) return true;
  try {
    // Source is the cell just written; it sits inside the destination, which is
    // safe because the engine resolves every source before it writes anything.
    wasm.session_fill(state.sheet, sel.row, sel.col, sel.row, sel.col, r.r0, r.c0, r.r1, r.c1);
    state.anchor = anchor;
    state.sel = sel;
    status.textContent = `filled ${(r.r1 - r.r0 + 1) * (r.c1 - r.c0 + 1)} cells`;
  } catch (e) { statusError(errText(e)); }
  draw();
  return true;
}

/// Excel's completion of a formula typed without its closing brackets: an
/// unterminated string is closed first, then every bracket
/// still open. Brackets inside a string or a quoted sheet name do not count,
/// and a surplus `)` is left for the formula guard to report.
export function closeFormula(value: string): string {
  if (!value.startsWith("=")) return value;   // a leading space makes it text
  let depth = 0;
  let quote = "";
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (quote) {
      if (ch === quote) {
        // A doubled quote is an escaped one, inside the same literal.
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

/// Excel's default data-validation alert text, for a rule that has none of
/// its own.
export const DV_DEFAULT_TEXT = "This value doesn't match the data validation restrictions defined for this cell.";

/// Excel's data-validation alert: Stop is Retry / Cancel, Warning
/// asks "Continue?" with Yes / No / Cancel, Information is OK / Cancel; the
/// rule's own title and message when it has them. The entry stays open while
/// it asks. Yes and OK `accept` it; Retry and No go back to it with the text
/// selected; Cancel puts the old value back.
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
    if (editSurface !== surface) return;   // the edit ended some other way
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
  // A message box is asking about this entry: the blur its button causes in
  // the formula bar must not commit (or ask) a second time.
  if (messageBoxUp()) return false;
  // An AutoComplete entry is stored as the column spells it.
  // Typed entry only: a host's or a script's write is never re-cased.
  if (source === "user") value = completedValue(value);
  value = closeFormula(value);
  // Cancellable before it is written, and told who is writing. A host without
  // either cannot enforce its own permissions, and cannot tell its own
  // programmatic write from a keystroke — so it echoes its change back into its
  // own store and loops.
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
  // A cross-sheet pick leaves the view on another sheet; go back before writing,
  // or the value would land on whichever sheet the user happened to end on.
  if (editHome && editHome.sheet !== state.sheet) {
    switchSheet(editHome.sheet, true);
    state.sel = { row: editHome.row, col: editHome.col };
    state.anchor = { ...state.sel };
  }
  // A cell under a data-validation rule refuses input the rule disallows. The
  // dropdown was previously a suggestion — anything typed over it was accepted,
  // which is the opposite of what a validation is for. Gated on typed entry
  // only, as in Excel: fill and paste are not checked.
  //
  // Excel asks in a message box, which this cannot await: the
  // commit is refused for now, the editor stays open, and an answer of Yes or
  // OK runs the commit again past the rule — `opts.resume` when the caller has
  // more to do than commit (Ctrl+Enter's fill), else this commit and the
  // caller's `opts.after` (Tab's or an arrow's move).
  if (!value.startsWith("=") && !opts.validated) {
    let bad = "";
    // The `catch` is belt and braces, not a decision: `session_validation_error`
    // returns a `String` rather than a `Result`, so it has no ordinary failure
    // to report and this cannot swallow a refusal. Reported as a fail-open
    // integrity hole and checked before being believed — the binding's return
    // type is the answer.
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
  // Reject an unparseable formula instead of silently storing it as text —
  // keep the editor open with the error, like Excel's formula guard.
  if (value.startsWith("=")) {
    let err = "";
    try { err = wasm.validate_formula(value); } catch {}
    if (err) {
      // Refuse the commit whether the edit came from the grid or the formula
      // bar — never silently store an unparseable formula as literal text. The
      // red outline and the refocus land on whichever surface was being typed
      // in, so the formula bar reports its own errors like the cell does.
      statusError(`Formula error: ${friendlyFormulaError(err)}`);
      if (editSurface) { editSurface.classList.add("invalid"); editSurface.focus({ preventScroll: true }); }
      return false;
    }
  }
  try {
    const mark = undoMark();
    wasm.session_set_cell(state.sheet, state.sel.row, state.sel.col, value);
    // A value with a hard line break is only legible with wrap on, so entering
    // one turns wrap on for that cell — as Excel does for Alt+Enter.
    if (value.includes("\n")) {
      const fmt = JSON.parse(wasm.session_cell_format(state.sheet, state.sel.row, state.sel.col)) as RawCellFormat;
      if (!fmt.w) {
        wasm.session_toggle_wrap(state.sheet, state.sel.row, state.sel.col, state.sel.row, state.sel.col);
      }
    }
    // A table grows to take in a value typed just below or beside it. Done
    // after the value lands so the engine sees the cell it is growing for.
    //
    // Swallowed deliberately: the value is already committed, and this call is
    // a probe as much as an edit — it is made after *every* commit, and the
    // common answer is "that cell borders no table". Reporting that would put
    // an error on the status bar for an edit that succeeded.
    try { wasm.session_table_autoexpand(state.sheet, state.sel.row, state.sel.col); } catch {}
    // A number or date too wide for a default-width column widens it, in the
    // same undo step.
    widenForEntry(mark, [{ r0: state.sel.row, c0: state.sel.col, r1: state.sel.row, c1: state.sel.col }]);
    // Nothing is written on success. This said "ok" after every
    // commit, which is a debug echo: Excel's bar goes back to "Ready", and the
    // value in the cell is the confirmation.
  } catch (e) {
    // A refused edit keeps the editor open on its own cell. Advancing would
    // move the cursor away from the thing that just failed and leave the
    // message pointing at a cell the user is no longer looking at — which is
    // how a protected sheet appeared to accept the value.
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
  // Move to the next row on Enter as a fresh single-cell selection (reset the
  // anchor + clear any multi-range, else anchor stays put and paints a ghost
  // 2-cell range).
  // Enter after an edit obeys the same rules as Enter on the grid: walk the
  // block if one is being walked, else return to the Tab run's column.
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

  // The active cell stays where it was: Excel selects the region
  // around it. The far corner travels for Shift+arrows afterwards.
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
  // A block that already *is* the used region has no wider step to take, so it
  // goes straight to the sheet rather than re-selecting itself.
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
  // Text whose CJK face is still downloading is measured with a stand-in
  // face. Collected, so the column is fitted again once the real face is in —
  // without that an early autofit is a permanent mis-fit.
  const pending: Array<[string, string]> = [];
  const items = JSON.parse(wasm.session_cells(state.sheet, 0, col, b.rows - 1, col)) as CellItemRaw[];
  // Read fresh rather than trusting `sheetMerges`, which is refreshed on draw:
  // autofit can run against a sheet edited since the last one.
  const merges = JSON.parse(wasm.session_merges(state.sheet)) as CellRange[];
  const spansColumns = (row: number): boolean =>
    merges.some((m) => row >= m.r0 && row <= m.r1 && col >= m.c0 && col <= m.c1 && m.c1 > m.c0);
  let maxw = 24;
  for (const it of items) {
    if (!it.t) continue;
    // A cell merged across columns cannot size one of them. Its text is as wide
    // as the whole span, so charging it to a single column makes that column as
    // wide as the title above the table — which is what "naive" meant here, and
    // it is why Excel leaves merged cells out of autofit rather than trying to
    // apportion them.
    if (spansColumns(it.r)) continue;
    ctx.font = cellFont(it);
    if (!again && !cjkFontsReady(ctx.font, String(it.t))) pending.push([ctx.font, String(it.t)]);
    const flat = ctx.measureText(String(it.t)).width;
    // Rotated text needs *less* width, not more: what the column has to hold is
    // the run projected onto the horizontal axis. Sizing to the flat width
    // leaves a column several times wider than the text in it, which is the
    // opposite of what autofit is for.
    if (it.rot === 255) {
      // Stacked: one glyph per line, so the width is the widest single glyph.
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
  // Said out loud, not swallowed: autofit is reached by double-clicking a
  // column boundary, and a protected sheet refuses the width. A refusal nobody
  // sees is a boundary you double-click again, harder.
  try { wasm.session_set_col_width(state.sheet, col, Math.ceil(maxw) + 14); }
  catch (e) { statusError(errText(e)); }
  draw();
  if (pending.length) {
    // Fit again when the faces arrive — but only if nothing has touched the
    // column since: a width the user dragged in the meantime is theirs.
    const sheet = state.sheet;
    const set = wasm.session_col_width(sheet, col);
    autofitPending.add(sheet + ":" + col);
    void Promise.all(pending.map(([font, text]) => cjkFontsLoaded(font, text))).then(() => {
      autofitPending.delete(sheet + ":" + col);
      if (state.sheet === sheet && wasm.session_col_width(sheet, col) === set) autofitColumn(col, true);
    });
  }
}

/// Columns whose autofit is waiting on a CJK face, for the browser gate.
const autofitPending = new Set<string>();

/// Columns this editor widened on entry, as `"sheet:col"` → the width it set.
/// Such a column is still Excel's to widen (a later, longer entry grows it
/// again); any other explicit width is the user's and is left alone. Checked
/// against the current width, so a column resized since — by hand, by a
/// co-editor, by an undo — drops out.
const entryWidened = new Map<string, number>();

/// Excel's widen-on-entry.
///
/// After an entry or a number-format change, a number (dates and times are
/// numbers) that no longer fits its column would paint as `#####`. Excel grows
/// the column instead — but only a column whose width the user never set, and
/// never for text, which spills. The fit test is the renderer's own (`tw >
/// w - 8`, with `cellFont` and the shared width cache) and the new width is
/// autofit's (`text + 14`), so what is measured is what is painted.
///
/// The width goes through `session_set_col_width`, the call a manual resize
/// makes, so collaborators receive the same `SetColumnWidth` either way. Then
/// `session_group_undo_since(mark)` folds it into the edit that caused it: one
/// Ctrl+Z takes back the value and the width together. Never narrows.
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
        // A cell merged across columns does not size one of them (autofit's rule).
        merges ??= JSON.parse(wasm.session_merges(sheet)) as CellRange[];
        if (merges.some((m) => it.r >= m.r0 && it.r <= m.r1 && c >= m.c0 && c <= m.c1 && m.c1 > m.c0)) continue;
        const tw = textWidth(cellFont(it), String(it.t));
        if (tw > cur - 8) need = Math.max(need, Math.ceil(tw) + 14);
      }
      if (need <= cur) continue;
      // A protected sheet refuses the width; the value still stands, and shows
      // ##### as it would in Excel under the same protection.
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

/// A mark for `widenForEntry`, taken before the edit it may widen for.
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
    // The same rule the other way round: text in a cell merged down several
    // rows is as tall as the span, and giving one row all of that height
    // over-sizes it by however many rows it shares with.
    if (spansRows(it.c)) continue;
    // `measureRowHeight` rather than a copy of its arithmetic. This used to
    // reimplement it — under a comment saying to match it exactly — and the
    // copy had no rotation case, so autofitting a row of rotated headings sized
    // it as though the text were flat and clipped every one of them. Since
    // autofit *persists* the height, and a persisted height pins the row
    // against further auto-growth, that was not self-correcting.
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
    // Shorthand doubles each nibble: #abc is #aabbcc.
    return [...hex].map((c) => c + c).join("").toUpperCase();
  }
  if (/^[0-9a-f]{6}$/.test(hex)) return hex.toUpperCase();
  const to255 = (n: number): number => Math.max(0, Math.min(255, Math.round(n)));
  const hx = (n: number): string => to255(n).toString(16).padStart(2, "0").toUpperCase();
  let m = v.match(/^rgba?\(([^)]+)\)$/);
  if (m) {
    // Alpha is accepted and dropped: the model has no alpha channel, and
    // silently keeping it would be a lie about what got stored.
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
    // A number in the heading row is strong evidence it is data, not a heading.
    if (head && head.n) return false;
  }
  return differs;
}

/// Excel's *current region* around a cell — the block bounded by blank rows
/// and columns that Ctrl+A's first press selects — or null for an empty cell.
export function currentRegion(row: number, col: number): CellRange | null {
  try {
    const j = wasm.session_block_bounds(state.sheet, row, col);
    return j && j !== "null" ? (JSON.parse(j) as CellRange) : null;
  } catch { return null; }
}

/// Excel's Sort Warning text. "Misty Sheets" where Excel says "Microsoft Excel".
export const SORT_WARNING_TEXT =
  "Misty Sheets found data next to your selection. Since you have not selected this data, " +
  "it will not be sorted.\n\nWhat do you want to do?";
/// Excel's answer to a sort from an empty cell with no data around it.
export const SORT_NOTHING_TEXT =
  "This can't be applied to the selected range. Select a single cell in a range and try again.";

/// What a sort acts on, asking first where Excel asks. Resolves to
/// `{r0,c0,r1,c1}`, or null when there is nothing to sort or the user cancelled.
///
/// - **One cell**: its current region. The editor used to sort the whole used
///   area from A1, so a second table across a blank column was reordered by a
///   key column it does not have.
/// - **A range with data beside it** (one column of a table): Excel's Sort
///   Warning — *Expand the selection* (the default) sorts the current region,
///   *Continue with the current selection* sorts only what is selected, Cancel
///   sorts nothing. "Beside" is the columns either side on the selection's
///   rows, which is where a row-wise sort would tear records apart; a range
///   that leaves out only the header row above it is the ordinary way to sort
///   without one, and is not asked about. [Excel's exact trigger is from
///   memory, unverified.]
/// - **Whole rows, columns or the sheet**: as selected, over the used extent.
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
  // Bounded like `looksLikeHeader`: a selection a million rows tall is asked
  // about its first few thousand, which is where the table it belongs to is.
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
  // The region around the active cell, or — when that cell is empty — around
  // the data found beside the selection; never smaller than the selection.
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

/// Columns holding data on the affected rows that the comparison does not cover.
///
/// The engine deletes whole *sheet rows*, so anything on those rows outside the
/// compared columns goes with them. Selecting A1:A6 and removing duplicates
/// deleted three values from column E — off-screen, in a column the user never
/// touched, under a status bar that said "removed 3 duplicate rows".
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

  // Excel notices adjacent data and offers to widen before it does anything.
  // Widening is offered rather than assumed, because comparing more columns
  // finds fewer duplicates — it is a different question, not a safer version of
  // the same one. Declining cancels: with the engine deleting whole rows there
  // is no third option that keeps the narrow comparison *and* the data.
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
    // The engine decides what the selection means: a genuinely two-dimensional
    // one is taken as given, anything thinner grows to the block around it.
    // Selecting the row 1 header and pressing Filter is the ordinary way to
    // reach this, and taken literally it asks for one row across all 16384
    // columns — no rows beneath the header, so every checklist was empty, and a
    // button on every column of the sheet.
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
  // A `before…` event asks the host for permission; anything else tells it what
  // happened. That distinction decides what a throw means.
  const asksPermission = name.startsWith("before");
  for (const handler of [...set]) {
    try {
      if (handler(event) === false) prevented = true;
    } catch (err) {
      console.error(`[misty-sheets] ${name} listener threw`, err);
      if (asksPermission) {
        // A permission check that threw did not say yes. Reading a crash as
        // consent is how a host's own rule gets bypassed by a bug in it.
        prevented = true;
      } else {
        // Not a veto — the edit has already happened — but not silence either.
        // A `cellsChanged` handler that throws while writing to the host's
        // store means the change exists here and nowhere else, which is the
        // shape of the submission this project once dropped without a word.
        // The console is not where a user is looking.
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

/// What the rules say about one command id: hidden by read-only's whitelist.
/// The same predicate `applyCommandRules()` stamps onto DOM nodes, so a
/// registered command with no node is held to exactly the same promise.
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

/// Follow the link on a cell, as Excel does.
///
/// A stored link or a `HYPERLINK()` formula — the engine answers for both, the
/// formula's target evaluated. An external target opens in a new window when
/// it is safe to; otherwise the location is a place in this workbook.
export function followHyperlink(row: number, col: number): boolean {
  let link: HyperlinkRaw | null = null;
  try { link = JSON.parse(wasm.session_hyperlink_at(state.sheet, row, col)) as HyperlinkRaw | null; } catch {}
  if (!link) return false;
  // A link with both is "open that document at this anchor" — Excel writes a
  // web page's `#part` as the location — so the two are joined.
  if (link.target) return openLinkTarget(link.location ? `${link.target}#${link.location}` : link.target);
  if (link.location) return goToLinkLocation(link.location);
  return false;
}

/// The URL a link may open, or `null` when it must not be opened.
///
/// Only web pages and e-mail. A workbook carries its links from wherever it
/// was written, and `javascript:` run from here would run *as this page*;
/// `data:` and `file:` are the same hazard by another route. `URL` does the
/// parsing, so a scheme dressed up with case, whitespace or control
/// characters is read the way the browser will read it.
export function safeLinkUrl(target: string | null | undefined): string | null {
  const text = String(target ?? "").trim();
  let url: URL;
  try { url = new URL(text); } catch { return null; }
  return ["http:", "https:", "mailto:"].includes(url.protocol) ? url.href : null;
}

function openLinkTarget(target: string): boolean {
  const url = safeLinkUrl(target);
  if (!url) {
    // Excel's words for a link it cannot open, in Excel's message box.
    void messageBox("Cannot open the specified file.");
    return false;
  }
  // `noopener` matters: without it the opened page can reach back through
  // `window.opener` and navigate this one.
  window.open(url, "_blank", "noopener,noreferrer");
  return true;
}

/// Select a link's in-document place: a cell, a range or a defined name,
/// resolved by the engine — the same resolver the Insert Hyperlink dialog
/// validates with. A place that does not resolve leaves the selection where it
/// is and says so, in Excel's words and Excel's message box.
export function goToLinkLocation(text: string): boolean {
  let place: ResolvedLocationRaw | null = null;
  try { place = JSON.parse(wasm.session_resolve_location(state.sheet, text)) as ResolvedLocationRaw | null; } catch {}
  if (!place) {
    void messageBox("Reference isn't valid.");
    return false;
  }
  if (place.sheet !== state.sheet) switchSheet(place.sheet);
  select(place.r0, place.c0);
  // A range is selected whole, the active cell at its top-left as in Excel.
  // `state.sel` is the active cell and `state.anchor` the far corner.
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
  // A multi-cell selection means "total each of these columns below itself",
  // which is Excel's behaviour and the reason it is worth selecting a block.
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
  // Excel walks past blanks to the nearest run of numbers, then takes that
  // whole run. Stopping at the first blank would make AutoSum useless one row
  // below a table, which is exactly where people press it.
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
  // Nothing to total: leave the cell alone and say so, rather than writing
  // `=SUM()` for the user to puzzle over.
  status.textContent = "nothing above or to the left to total";
}

export function clearSelection(): void {
  // Delete over a Ctrl+click selection is one undo step, as Clear All and the
  // formatting commands are.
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

/// Park the idle IME host on the active cell.
///
/// While no edit is open the in-cell editor is still the grid's keyboard, at
/// zero size (see `armImeHost`). Where it sits is where the operating system
/// opens its candidate window for the first keystroke of a composition, so it
/// sits where Excel's does: on the active cell. Two style writes, and only
/// when the cell moved — `draw()` calls this every frame.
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
  // Clamp to the pane the anchor lives in. Two things go wrong otherwise: the
  // box is written in raw grid coordinates, so a cell scrolled under the frozen
  // band or the headers would have the editor floating over them; and a merge
  // straddling a freeze line has a pinned start and a scrolling end, which
  // cross over once the far half scrolls out and give the box a negative size.
  const f = state.freeze || { fc: 0, fr: 0, bodyX0: HW, bodyY0: HH };
  const rect = wrap.getBoundingClientRect();
  const z = state.zoom;
  const loX = col < f.fc ? HW : f.bodyX0, hiX = m && m.c1 < f.fc ? f.bodyX0 : rect.width / z;
  const loY = row < f.fr ? HH : f.bodyY0, hiY = m && m.r1 < f.fr ? f.bodyY0 : rect.height / z;
  const left = Math.max(loX, x), top = Math.max(loY, y);
  // Grid units → CSS pixels: the canvas is scaled, this element is not.
  inline.style.left = left * z + "px";
  inline.style.top = top * z + "px";
  // The cell's own font at the cell's size, as Excel edits in place — it was a
  // fixed 13px monospace, so typing into a Calibri cell
  // switched to a code font. Read once per cell: this runs every frame.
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
  // Grow rightward to fit the entry, as Excel's in-cell editor does, up to
  // the edge of the pane. The cell's own width is the floor, so
  // a short entry still sits exactly over its cell. Measured with the box at
  // the cell's width first: `scrollWidth` of a no-wrap textarea is its text.
  const cellW = Math.max(0, Math.min(x1, hiX) - left) * z;
  inline.style.width = cellW + "px";
  const need = inline.scrollWidth + 6;
  const room = Math.max(cellW, (hiX - left) * z);
  inline.style.width = Math.min(Math.max(cellW, need), room) + "px";
  if (need <= room) inline.scrollLeft = 0;
  const boxH = Math.max(0, Math.min(y1, hiY) - top) * z;
  // Grow past the cell for a multi-line entry (Alt+Enter), the way Excel's
  // in-cell editor does — the value is taller than the cell until it commits.
  inline.style.height = boxH + "px";
  if (inline.value.includes("\n")) {
    inline.style.height = Math.max(boxH, Math.min(inline.scrollHeight, 400)) + "px";
  }
}

export function startInline(initial?: string, caretAtEnd = false): void {
  beginEdit(inline, initial, caretAtEnd);
  // The opening keystroke is written by the grid, not typed into the editor,
  // so no `input` event runs AutoComplete for it — and one letter is often
  // enough to pick out an entry.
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
  const bang = piece.lastIndexOf("!"); // keep 'Sheet'! / Sheet! as written
  const head = bang >= 0 ? piece.slice(0, bang + 1) : "";
  const parts = (bang >= 0 ? piece.slice(bang + 1) : piece).split(":");
  const first = A1_PART.exec(parts[0]);
  if (!first) return false;
  // 0 = A1, 1 = $A$1, 2 = A$1, 3 = $A1 — the order Excel steps through.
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

/// An error in the status bar describes one cell; it ends when the edit is
/// cancelled or the selection leaves that cell.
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
  // In manual mode Excel writes "Calculate" here when an edit is waiting on
  // one, and it is the only cue that what is on screen is not what the
  // formulas say. Without it, turning calculation off looks like the sheet has
  // stopped working.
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
  // The size readout belongs to *extending*, however it is being done — dragging
  // or Shift+arrow. It previously only appeared for the mouse, so a keyboard
  // selection gave no idea how big it had got.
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
  if (inStringLiteral(before)) return null; // don't autocomplete inside "text"
  // A defined name may start with `_` or `\` and hold `_` (`Region_North`),
  // which a function name never does; without them the token stopped at the
  // underscore and the name dropped out of the list mid-word.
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
    if (c === '"') { // skip a "…" literal, doubled quotes and all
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
      // The word immediately before the paren, if any, names the call.
      const name = /([A-Za-z][A-Za-z0-9.]*)$/.exec(upto.slice(0, i));
      // `at` is where the name starts, which is where its hint is anchored.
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
  // A function opens its argument list; a name or a table is a value in its
  // own right and is written bare, as Excel writes it.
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
  if (inStringLiteral(raw)) return false; // caret inside a "text" literal
  const before = raw.trimEnd();
  if (before === "=") return true;
  return "=+-*/^(,:&<>% ".includes(before[before.length - 1]);
}

export function insertRef(text: string): void {
  if (!editSurface) return;
  // Picking on another sheet writes a qualified reference. Quote the name when
  // it is not a bare word, and double any quote inside it, as Excel does.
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

/// The Excel serial for right now, in **local** time.
///
/// Whole days since 1899-12-30, with the time of day as the fraction; 25569 is
/// 1970-01-01, which is where the epoch lands on that scale.
///
/// Local, not UTC, because that is what `TODAY` means to a person: a
/// spreadsheet that rolls over at midnight UTC shows yesterday's date to most
/// of the world for part of every day. `getTimezoneOffset` is minutes to *add*
/// to local time to reach UTC, so it is subtracted here.
export function excelSerialNow(): number {
  const now = new Date();
  const local = now.getTime() - now.getTimezoneOffset() * 60_000;
  return local / 86_400_000 + 25569;
}

/// Give the engine the clock and seed its volatile functions read.
///
/// The engine deliberately reads no clock — a calc engine that reaches for the
/// wall clock cannot be tested or replayed — so the host supplies one. **No
/// host ever did**, which is why `TODAY()` returned 0 and `RAND()` returned one
/// fixed sequence for as long as those functions have existed.
///
/// Called before each edit and each explicit recalculation rather than once at
/// load: that is what makes `NOW()` current and `RAND()` reroll, which is what
/// Excel does on every recalculation.
export function syncVolatileClock(): void {
  try { wasm.session_set_volatile(excelSerialNow(), Date.now() % 9007199254740991); }
  catch { /* an engine that has not booted yet has nothing to tell */ }
}

/// Excel's words for the edits the engine refuses by code, raised in
/// its message box rather than the status bar — Excel stops and says why.
/// "Microsoft Excel" in Excel's text is our name here, as in the title bar.
const REFUSALS: Record<string, string> = {
  // The M365 wording, as quoted on Microsoft's Tech Community
  // and in university IT guides (support.microsoft.com KB 305568 has the older
  // "cannot shift nonblank cells off the worksheet").
  "SHEETS-TXN-0003": "Misty Sheets can't insert new cells because it would push non-empty cells off the end of the worksheet. " +
    "These non-empty cells might appear empty but have blank values, some formatting, or a formula. " +
    "Delete enough rows or columns to make room for what you want to insert and then try again.",
  // Insert/Delete Cells that would cut one in two. The table text
  // is M365's ("This won't work because it would move cells in a table on your
  // worksheet.", Microsoft Tech Community); the merge and PivotTable texts are
  // from memory of M365 and unverified.
  "SHEETS-TXN-0004": "We can't do that to a merged cell.",
  "SHEETS-TXN-0005": "This won't work because it would move cells in a table on your worksheet.",
  "SHEETS-TXN-0006": "We can't make this change for the selected cells because it will affect a PivotTable. " +
    "Use the field list to change the report. If you are trying to insert or delete cells, move the PivotTable and try again.",
};

/// Report a refused edit: Excel's message box for a refusal it has words for,
/// the status bar for everything else.
export function refuseEdit(text: string): void {
  const code = Object.keys(REFUSALS).find((c) => String(text).includes(c));
  if (code) void messageBox(REFUSALS[code]);
  else statusError(text);
}

export function tryEdit(fn: () => void): void {
  // Before the edit, because an edit recalculates: setting the clock afterwards
  // would date every volatile cell one edit behind.
  syncVolatileClock();
  try { fn(); } catch (e) { refuseEdit(errText(e)); }
  // Any edit can add, remove or re-wrap a grown row, so the growth map — and
  // every offset derived from it — has to be rebuilt.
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

/// A new workbook is blank.
export function seed(): void {
  wasm.session_clear_history();
  markSaved();
  select(0, 0);
}
