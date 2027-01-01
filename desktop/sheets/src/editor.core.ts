// SPDX-License-Identifier: Apache-2.0

import initWasm, * as wasmModule from "../pkg/misty_sheets_wasm";
import { editorSignal, hasSheetsRoot, htmlEl, type SheetsRoot } from "./domRoot";
import { chromeSlice, currentScope, maybeCurrentScope, surfaceOf } from "./scope";
import { bumpSheetsSync, getSheetsUi, setSheetsUi, type SheetsPanelId } from "./sheetsUiStore";
import type { OfficeMenuItemSpec, OfficeMenuSection } from "../../office-chrome";
import { setSheetsHost, sheetsHost, type SheetsHost } from "./sheetsHost";
import { initPaintFontListener, type CellPaintItem, type FilterRegionInfo, type TableOutline } from "./editor.paint";
import { initCommandPolicy } from "./editor.selection";
import { initDialogs } from "./editor.dialogs";
import { start as startRibbon, stop as stopRibbon } from "./compactSync";
import type { ThemeColorLink } from "./editor.formatting";
import type { FnInfoEntry } from "./fn-info";
import type { FormulaBarSizer } from "./editor.formula-bar";
import type { HiddenColMark, HiddenRowMark } from "./editor.geometry";
import type { PivotAreaKey } from "./editor.pivot";
import type { ChartFrameRect } from "./editor.charts";
import type { FindMatch } from "./editor.find";
import type { CommentThread } from "./editor.sheets";
import type { SelectionGrid } from "./editor.clipboard";

export type WasmModule = typeof wasmModule;

export interface CellCoord { row: number; col: number; }
export interface CellRect { r0: number; c0: number; r1: number; c1: number; }
export interface ScreenRect { x: number; y: number; w: number; h: number; }
export interface ResizeState { axis: "col" | "row"; index: number; previewPx: number; originPx?: number; scope?: "all" | "band" | "one" | number[]; b0?: number; b1?: number; startPx?: number; startSize?: number; }
export interface FreezeDragState { axis: "col" | "row"; px: number; py: number; }
export interface FreezeState { fc: number; fr: number; bodyX0: number; bodyY0: number; }
export interface MoveDragState { axis: "col" | "row"; at: number; count: number; before: number; px0?: number; py0?: number; px?: number; py?: number; start?: number; }
export interface FillDragState { src: CellRect; dst: CellRect | null; }
export interface ValidationChevron { x: number; y: number; w: number; h: number; values: string[]; }
export interface OutlineToggle { x: number; y: number; w: number; h: number; index: number; columns: boolean; }
export interface FilterButton { x: number; y: number; w: number; h: number; col: number; row: number; region?: FilterRegionInfo; }
export interface FilterInfo { r0: number; c0: number; r1: number; c1: number; cols: Set<number>; hidden: number; }
export interface ChartSelection { sheet: number; index: number; }
export interface ChartDragState { index: number; handle: number | null; x0: number; y0: number; px: number; py: number; }
export interface PanelChartState {
  sheet: number;
  index: number;
}
export interface PanelPivotState {
  sheet: number;
  index: number;
}
export interface PanelNoteState { ta: HTMLTextAreaElement; addrEl: HTMLElement; cell: string; render: () => void; refresh?: () => void; }
export interface NoteEditorState { el: HTMLElement; ta: HTMLTextAreaElement; sheet: number; row: number; col: number; author: string; original: string; }
export interface TraceBlock { s: number; r0: number; c0: number; r1: number; c1: number; }
export interface RefSpan { s: number; e: number; r0: number; c0: number; r1: number; c1: number; sh?: string | null; }
export interface PointModeState { anchor: CellCoord; cur: CellCoord; start: number; end: number; }
export interface AcMatch { n: string; sig: string; kind?: string; d?: string; }
export interface AcState { matches: AcMatch[]; idx: number; start: number; }
export interface FormulaRefDrag { anchor: CellCoord; start: number; end: number; }
export interface ClipMarchState { sheet: number; r0: number; c0: number; r1: number; c1: number; cut: boolean; }
export interface PainterState { row: number; col: number; sticky: boolean; }
export interface EditHomeState { sheet: number; row: number; col: number; }
export interface LastFillState { src: CellRect; dst: CellRect; sheet?: number; }
export interface EditorState {
  sheet: number;
  scrollX: number;
  scrollY: number;
  scroll?: { row?: number; col?: number };
  firstRow: number;
  zoom: number;
  firstCol: number;
  sel: CellCoord;
  anchor: CellCoord;
  selKind: "cells" | "rows" | "cols" | "all" | "none";
  endMode: boolean;
  ranges: CellRect[];
  dragging: boolean;
  headerDrag: "row" | "col" | null;
  editing: boolean;
  resize: ResizeState | null;
  freezeDrag: FreezeDragState | null;
  moveDrag: MoveDragState | null;
  fill: FillDragState | null;
  freeze: FreezeState;
}
export interface GeoState {
  colW: number[];
  colX: number[];
  rowH: number[];
  rowY: number[];
  cols: number;
  rows: number;
  colIdx: number[];
  rowIdx: number[];
  colOf: Map<number, number>;
  rowOf: Map<number, number>;
}
import { register as registerCommand, run as runRegisteredCommand } from "./commands";
import { paintList } from "./editor.paintlist";
import { registerRibbonCommands } from "./editor.commands";
import { applyChart, chartDragRect, chartHandlePoints, currentChart, refreshChartPanel } from "./editor.charts";
import { doCopy, doCut, doPaste, doPasteMode, download, htmlText } from "./editor.clipboard";
import {
  documentPropertiesDialog,
  cellMenu,
  cellStyleGallery,
  closeSheetMenu,
  confirmModal,
  messageBox,
  PIVOT_CELL_TEXT,
  PROTECTED_SHEET_TEXT,
  sheetRef,
  customFormatDialog,
  deleteSheetWithConfirm,
  formatCellsDialog,
  insertDeleteDialog,
  goToDialog,
  goToSpecialDialog,
  goalSeekDialog,
  headerMenu,
  hyperlinkDialog,
  manageCfRules,
  openColumnFilter,
  openNameBoxList,
  openNameManager,
  nameDialog,
  protectSheetCommand,
  openValidationMenu,
  pasteSpecialDialog,
  refreshTablePanel,
  refreshValidationPrompt,
  sheetMenu,
  sizeDialog,
  sortDialog,
  tableDialog,
  textToColumnsDialog,
  togglePanel,
} from "./editor.dialogs";
import { colName, findStep, gotoName, navTarget, openFind, openReplace } from "./editor.find";
import {
  adjustDecimals,
  applyPainter,
  armPainter,
  bdIcon,
  clearFormats,
  hideFillOptions,
  mergeInSel,
  mergeVariant,
  setAlign,
  setBorder,
  setFill,
  setFontColor,
  setFontName,
  setFontSize,
  setIndent,
  setNumberFormat,
  setRotation,
  setTextOverflow,
  setValign,
  setVertAlign,
  showFillOptions,
  stepFontSize,
  toggleBold,
  toggleBorder,
  toggleItalic,
  toggleStrike,
  toggleUnderline,
  updateFill,
} from "./editor.formatting";
import {
  anchorPoint,
  anchoredRect,
  boundaryAt,
  cellAt,
  cellPx,
  clampScroll,
  colAtX,
  colWidthOf,
  dragTargetXY,
  edgeVelocity,
  effectiveRange,
  ensureVisible,
  filterButtonAt,
  freezeHandleAt,
  freezeHit,
  fscreenX,
  fscreenY,
  hiddenMarkAt,
  mergeAt,
  outlineToggleAt,
  resize,
  rowAtPx,
  rowAtY,
  rowOffsetPx,
  selRect,
  sheetNameAt,
  spanX,
  spanY,
  unhideMark,
  updateGridCounts,
  updateResize,
  usedBounds,
} from "./editor.geometry";
import {
  errText,
  hideSignatureTip,
  hideTip,
  relabel,
  relabelMenubar,
  showTip,
  statusError,
  t,
  tipify,
} from "./editor.i18n";
import {
  applyAccent,
  applyTheme,
  cellFg,
  cellFont,
  cellLineH,
  currentTheme,
  drawChartSelection,
  drawEdge,
  drawFilterRegion,
  FILTER_ARROW_W,
  drawFreezeDividers,
  drawMoveDropIndicator,
  drawMoveGhost,
  drawTableOutlines,
  drawFreezeHandles,
  drawImages,
  drawRuns,
  drawStretched,
  drawTraceArrows,
  fontStack,
  neededRowHeight,
  paintRefTokens,
  quadClip,
  ensureExportFonts,
  runsWidth,
  textWidth,
  textY,
  wrapLines,
  fitGeneral,
} from "./editor.paint";
import {
  applyPivot,
  currentPivot,
  pivotAt,
  pivotBlocks,
  refreshAllPivots,
  refreshPivotHere,
  refreshPivotPanel,
} from "./editor.pivot";
import {
  mirrorEdit,
  relativeTime,
} from "./editor.mirror";
import {
  acceptAutocomplete,
  addColumnRange,
  addRange,
  addRowRange,
  afterFilterChange,
  allRanges,
  applyCommandRules,
  autoSum,
  autofillToNeighbour,
  autofitColumn,
  undoMark,
  widenForEntry,
  autofitRow,
  callAtCaret,
  cancelEdit,
  clearSelection,
  commandId,
  commit,
  commitToSelection,
  ctrlA,
  currentFnToken,
  currentTable,
  cycleAnchors,
  deleteLines,
  doRedo,
  doUndo,
  emitStateEvents,
  endInline,
  fillWithin,
  followHyperlink,
  insertLines,
  insertRef,
  on,
  placeImeHost,
  positionInline,
  refAcceptable,
  refreshFormulaBar,
  removeDuplicates,
  renderAutocomplete,
  runCommand,
  seed,
  selectAll,
  selectedBands,
  selectColsSpan,
  selectColumn,
  selectRow,
  selectRowsSpan,
  sortRange,
  startInline,
  stepFrom,
  stepWithin,
  toggleFilter,
  syncVolatileClock,
  tryEdit,
  updateCellMode,
  updateNameBox,
  updateStats,
} from "./editor.selection";
import {
  calcMode,
  clearAll,
  clearMyView,
  commentAuthor,
  commentStamp,
  commitFreezeDrag,
  isDirty,
  markSaved,
  moveTab,
  openBytes,
  openBytesAsync,
  documentName,
  setDocumentName,
  printSheet,
  readOnly,
  readOutline,
  readThread,
  recalculateNow,
  renameSheet,
  newDocument,
  downloadItems,
  saveAs,
  setCalculationMode,
  setCellProtection,
  setCommentAuthor,
  setEndMode,
  setFreeze,
  setReadOnly,
  setViewOption,
  setZoom,
  sheetProtectedNow,
  switchSheet,
  viewOptions,
  wireZoom,
} from "./editor.sheets";

import { dropStaleStatusMessage, wireStatusBar } from "./editor.statusbar";
import { openMacrosWindow } from "./editor.macros-window";
import { openVbaViewer } from "./editor.vba-viewer";
import { caretPoint, initFormulaBarSizer, keepCaretInView } from "./editor.formula-bar";
import { openTrustCenter } from "./editor.network";
import { customFunctionInfo, customFunctionsTick } from "./editor.custom-functions";

export { chartDragRect, chartHandlePoints } from "./editor.charts";
export { decodeTextBytes, doCopy, doCut, doPaste, doPasteMode, download } from "./editor.clipboard";
export {
  closeSheetMenu,
  confirmModal,
  messageBox,
  messageBoxUp,
  selectBoxes,
  sheetRef,
  manageCfRules,
  refreshTablePanel,
  reportImportIssues,
} from "./editor.dialogs";
export { colName, gotoName, parseNameRange } from "./editor.find";
export { applyTableStyle, formatSel, setNumberFormat } from "./editor.formatting";
export {
  anchoredRect,
  cellAt,
  cellPx,
  colAtX,
  effectiveRange,
  ensureVisible,
  fscreenX,
  fscreenY,
  mergeAt,
  resize,
  rowAtY,
  rowOffsetPx,
  selRect,
  sheetNameAt,
  spanX,
  spanY,
  usedBounds,
} from "./editor.geometry";
export { errText, fmtNum, friendlyFormulaError, friendlyOpenError, setTip, statusError, t } from "./editor.i18n";
export {
  cellFont,
  growthBefore,
  measureRowHeight,
  cjkFontsLoaded,
  cjkFontsReady,
  textWidth,
  tintColor,
} from "./editor.paint";
export {
  clearKeepWaiting,
  mirrorEdit,
  mirrorFor,
  offerKeepWaiting,
  syncMirrorBox,
  wasStopped,
} from "./editor.mirror";
export {
  afterFilterChange,
  allRanges,
  applyCommandRules,
  applySort,
  autoSum,
  undoMark,
  widenForEntry,
  clearSelection,
  currentTable,
  endInline,
  looksLikeHeader,
  parseColor,
  refreshFormulaBar,
  resolveSortTarget,
  sortRange,
  tryEdit,
  updateCellMode,
  updateNameBox,
} from "./editor.selection";
export {
  applyPersonalFilter,
  calcMode,
  markSaved,
  needsRecalc,
  documentName,
  printSheet,
  readOnly,
  readThread,
  recalculateNow,
  renameSheet,
  resetView,
  setFreeze,
  setReadOnly,
  setZoom,
  switchSheet,
} from "./editor.sheets";

export let wasm: WasmModule = wasmModule;

let sheetsWasmPromise: Promise<unknown> | null = null;
let sheetsWasmReady = false;

export async function warmSheetsEngine(): Promise<void> {
  if (sheetsWasmReady) return;
  if (!sheetsWasmPromise) {
    sheetsWasmPromise = Promise.resolve(
      initWasm(new URL("../pkg/misty_sheets_wasm_bg.wasm", import.meta.url)),
    ).then(
      (result) => {
        sheetsWasmReady = true;
        return result;
      },
      (error) => {
        sheetsWasmPromise = null;
        throw error;
      },
    );
  }
  await sheetsWasmPromise;
}

let mistySheetsRoot: HTMLElement = undefined as unknown as HTMLElement;
export let mistySheetsOverlayHost: HTMLElement = undefined as unknown as HTMLElement;
export let mistySheetsThemeHost: HTMLElement = undefined as unknown as HTMLElement;

export const qs = <T extends HTMLElement = HTMLElement>(sel: string): T | null => mistySheetsRoot.querySelector<T>(sel);
export const qsa = <T extends HTMLElement = HTMLElement>(sel: string): NodeListOf<T> => mistySheetsRoot.querySelectorAll<T>(sel);
export const activeEl = (): Element | null => document.activeElement;

const HEADER_H = 20;
const HEADER_W_MIN = 30;
let rowBandCache: number[] | null = null;
function rowBandFor(digits: number): number {
  if (!rowBandCache) {
    const probe = document.createElement("canvas").getContext("2d");
    rowBandCache = [0];
    if (probe) {
      probe.font = "12px system-ui, sans-serif";
      for (let d = 1; d <= 7; d++) {
        rowBandCache.push(Math.ceil(probe.measureText("8".repeat(d)).width) + 10);
      }
    } else {
      for (let d = 1; d <= 7; d++) rowBandCache.push(HEADER_W_MIN);
    }
  }
  const d = Math.max(1, Math.min(7, digits));
  return Math.max(HEADER_W_MIN, rowBandCache[d]);
}
export let HW = 30;
export let HH = HEADER_H;
const OUTLINE_STEP = 11;
let GW = 0;
let GH = 0;
let outlineRowMax = 0;
let outlineColMax = 0;
export let outlineToggles: OutlineToggle[] = [];
let cornerMarkBox: ScreenRect | null = null;
function syncHeaderMetrics() {
  let hidden = false;
  try { hidden = !!(wasm && wasm.session_headers_hidden(state.sheet)); } catch {}
  outlineRowMax = outlineColMax = 0;
  if (wasm && !hidden) {
    try {
      outlineRowMax = JSON.parse(wasm.session_outline(state.sheet, 0, 0, false)).max || 0;
      outlineColMax = JSON.parse(wasm.session_outline(state.sheet, 0, 0, true)).max || 0;
    } catch {}
  }
  GW = outlineRowMax ? outlineRowMax * OUTLINE_STEP + 8 : 0;
  GH = outlineColMax ? outlineColMax * OUTLINE_STEP + 8 : 0;
  const deepest = Math.max(1, (state.scroll?.row ?? 0) + 200, (state.sel?.row ?? 0) + 1);
  HW = hidden ? 0 : rowBandFor(String(deepest).length) + GW;
  HH = hidden ? 0 : HEADER_H + GH;
}
const INDENT_PX = 10;
export const ZOOM_MIN = 0.25, ZOOM_MAX = 2;
export let COL_W = 64;
export let ROW_H = 20;

export const state: EditorState = {
  sheet: 0,
  scrollX: 0,
  scrollY: 0,
  firstRow: 0,
  zoom: 1,
  firstCol: 0,
  sel: { row: 0, col: 0 },
  anchor: { row: 0, col: 0 },
  selKind: "cells",
  endMode: false,
  ranges: [],
  dragging: false,
  headerDrag: null,
  editing: false,
  resize: null,
  freezeDrag: null,
  moveDrag: null,
  fill: null,
  freeze: { fc: 0, fr: 0, bodyX0: 30, bodyY0: 20 },
};
let fillHandleRect: { x: number; y: number } | null = null;
let touchHandles: { tl: { x: number; y: number } | null; br: { x: number; y: number } | null } = { tl: null, br: null };
let handleDrag: { corner: "tl" | "br" } | null = null;
let touchSeen = false;
export let validationChevron: ValidationChevron | null = null;
let commentCells = new Set<string>();
let linkCells = new Set<string>();
let linkPress: { row: number; col: number; held: boolean; timer?: ReturnType<typeof setTimeout> | number } | null = null;
const LINK_HOLD_MS = 600;
let tablesInView: TableOutline[] = [];
export const imageCache = new Map();

const EMU_PER_PX = 9525;
export const emuToPx = (emu: number): number => emu / EMU_PER_PX;
const pxToEmu = (px: number): number => Math.round(px * EMU_PER_PX);
export const offCanvas = (r: ScreenRect): boolean =>
  r.x + r.w < HW || r.y + r.h < HH || r.x > canvas.clientWidth || r.y > canvas.clientHeight;

export let chartFrames: ChartFrameRect[] = [];
export let chartSel: ChartSelection | null = null;
export let chartDrag: ChartDragState | null = null;
export const CHART_HANDLE = 4;

function drawCharts(withQuad: (row: number, col: number, fn: () => void) => void): void {
  if (!wasm) return;
  chartFrames = [];
  let charts = [];
  try {
    const payload = wasm.session_chart_frames(state.sheet);
    charts = JSON.parse(payload);
  } catch { return; }
  for (const [index, ch] of charts.entries()) {
    const { x: x0, y: y0, w, h } = anchoredRect(ch);
    chartFrames.push({ index, x: x0, y: y0, w, h });
    if (offCanvas({ x: x0, y: y0, w, h })) continue;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();
    try {
      const T = 1440 / 96;
      paintList(
        ctx,
        JSON.parse(
          wasm.session_chart_items(
            state.sheet,
            index,
            Math.round(x0 * T),
            Math.round(y0 * T),
            Math.round(w * T),
            Math.round(h * T),
          ),
        ),
      );
    } catch {
    }
    ctx.restore();
  }
  drawChartSelection();
}

export function tableTextAt(r: number, c: number): string | null {
  for (const t of tablesInView) {
    if (r < t.r0 || r > t.r1 || c < t.c0 || c > t.c1) continue;
    const isHeader = (t.headers ?? 0) > 0 && r === t.r0;
    const isTotals = (t.totals ?? 0) > 0 && r === t.r1;
    return isHeader || isTotals ? "#" + t.headerText : "#" + t.bodyText;
  }
  return null;
}
let errorCells = new Set<string>();
let numericTextCells = new Set<string>();
const ERROR_FLAG_COLOR = "#2f9e44";
const NOTE_MARK_COLOR = "#e5484d";

const ERROR_HELP: Record<string, string> = {
  "#DIV/0!": "Dividing by zero, or by an empty cell.",
  "#VALUE!": "A value has the wrong type — often text where a number is expected.",
  "#REF!": "A reference points at cells that no longer exist (deleted rows or columns).",
  "#NAME?": "An unrecognised name — check the function spelling, or a missing defined name.",
  "#NUM!": "A number the calculation can't represent — out of range, or not a real result.",
  "#N/A": "A lookup found no match.",
  "#NULL!": "Two ranges that were intersected don't overlap.",
  "#SPILL!": "A result needs more room than is free.",
  "#CALC!": "The calculation produced nothing — a filter that matched no rows, usually.",
  "#BUSY!": "A custom function is still computing; the answer appears when it arrives.",
};
export let dragPos: { px: number; py: number } | null = null;
let autoRaf = 0;

const DEFAULT_SCROLL_DAMP = 0.8;
let scrollDamp = DEFAULT_SCROLL_DAMP;

export let canvas!: HTMLCanvasElement;
export let ctx!: CanvasRenderingContext2D;
export let wrap!: HTMLElement;
export let inline!: HTMLTextAreaElement & { _fontKey?: string | null };
export let selStats!: HTMLElement;
let vscroll!: HTMLElement;
let vthumb!: HTMLElement;
let hscroll!: HTMLElement;
let hthumb!: HTMLElement;
export let fInput!: HTMLTextAreaElement;
export let cellRef!: HTMLInputElement;
const statusDataset: Record<string, string> = {};
export const status = {
  get textContent(): string {
    return getSheetsUi()?.statusText ?? "";
  },
  set textContent(v: string | null) {
    setSheetsUi({ statusText: String(v ?? ""), statusKind: "normal" });
  },
  dataset: statusDataset,
} as unknown as HTMLElement;

const css = (name: string): string =>
  getComputedStyle(mistySheetsRoot)
    .getPropertyValue(name)
    .trim();
export let colors: Record<string, string> = {};
export function readColors() {
  colors = {
    bg: css("--misty-sheets-background-color") || "#fff",
    fg: css("--misty-sheets-text-color") || "#0b0d12",
    muted: css("--misty-sheets-muted-text-color") || "#7b8391",
    grid: css("--misty-sheets-gridline-color") || "#f0f1f4",
    headerBg: css("--misty-sheets-surface-color") || "#f6f7f9",
    accent: css("--misty-sheets-accent-color") || "#0e7a55",
    sel: css("--misty-sheets-selection-color") || "rgba(14,122,85,.11)",
    findHit: css("--misty-sheets-find-highlight-color") || "rgba(245,158,11,.28)",
    tableHeader: css("--misty-sheets-table-header-color") || "rgba(47,109,246,.16)",
    tableBand: css("--misty-sheets-table-band-color") || "rgba(127,140,170,.09)",
    freezeLine: css("--misty-sheets-freeze-line-color") || "#5f6368",
  };
}

export const geo: GeoState = {
  colW: [],
  colX: [],
  rowH: [],
  rowY: [],
  cols: 0,
  rows: 0,
  colIdx: [],
  rowIdx: [],
  colOf: new Map<number, number>(),
  rowOf: new Map<number, number>(),
};

export const MIN_LINE = 8;
export const RESIZE_GRAB = 5;
export let geoItems: CellPaintItem[] = [];
let edgeItems: CellPaintItem[] = [];
let contRuns = new Map<string, { r: number; c0: number; c1: number }>();
export let sheetMerges: CellRect[] = [];
let dragTab = -1;

export let heightMemo = new Map<string, number | null>();

export let growthRows: number[] = [];
export let growthPrefix: number[] = [0];
export let growthTotal = 0;
export let growthDirty = true;
export let growthByRow = new Map<number, number>();
export let growthBase = 20;
export let growthCoveredTo = Infinity;
let growthKey = "";

export function invalidateGrowth() { growthDirty = true; }

export function syncGrowth() {
  let key = "";
  try { key = `${state.sheet}|${wasm ? wasm.session_edits_applied() : 0}`; } catch { }
  if (key !== growthKey) { growthKey = key; growthDirty = true; }
  if (growthDirty) rebuildGrowth();
}

export function clearHeightMemo() { heightMemo = new Map(); }

export function rebuildGrowth() {
  growthDirty = false;
  growthRows = [];
  growthPrefix = [0];
  growthTotal = 0;
  growthByRow = new Map();
  growthCoveredTo = Infinity;
  if (!wasm) return;
  let payload;
  try { payload = JSON.parse(wasm.session_autofit_candidates(state.sheet)); } catch { return; }
  const base = payload.default || 20;
  growthBase = base;
  const extra = new Map();
  const widths = new Map();
  for (const it of payload.cells || []) {
    let cw = widths.get(it.c);
    if (cw === undefined) { cw = colWidthOf(it.c); widths.set(it.c, cw); }
    const needed = neededRowHeight(it, cw);
    if (needed === null || needed <= base) continue;
    const grow = needed - base;
    if (grow > (extra.get(it.r) || 0)) extra.set(it.r, grow);
  }
  growthByRow = extra;
  if (payload.truncated) {
    const cells = payload.cells || [];
    growthCoveredTo = cells.length ? cells[cells.length - 1].r - 1 : -1;
  }
  growthRows = [...extra.keys()].sort((a, b) => a - b);
  let acc = 0;
  for (const r of growthRows) {
    acc += extra.get(r);
    growthPrefix.push(acc);
  }
  growthTotal = acc;
  if (payload.truncated) {
    status.textContent = "too many auto-height rows to measure — scrolling may drift";
  }
}

export const fscreenXEnd = (col: number): number => {
  const x = colXAt(col);
  return x !== undefined ? x + colWAt(col) : fscreenX(col + 1);
};
export const fscreenYEnd = (row: number): number => {
  const y = rowYAt(row);
  return y !== undefined ? y + rowHAt(row) : fscreenY(row + 1);
};

export const _fontStackCache = new Map();
let _fontFamilies: { n: string; k: string; f: string }[] | null = null;
function fontFamilies(): { n: string; k: string; f: string }[] {
  if (!_fontFamilies) {
    try { _fontFamilies = JSON.parse(wasm.font_families()); } catch { _fontFamilies = []; }
  }
  return _fontFamilies ?? [];
}

function measure() {
  syncHeaderMetrics();
  const rect = wrap.getBoundingClientRect();
  const v = { w: rect.width / state.zoom, h: rect.height / state.zoom };
  if (!wasm) {
    geo.colW = geo.colX = geo.colIdx = geo.rowH = geo.rowY = geo.rowIdx = [];
    geo.colOf = new Map(); geo.rowOf = new Map();
    geo.cols = geo.rows = 0;
    state.freeze = { fc: 0, fr: 0, bodyX0: HW, bodyY0: HH };
    return v;
  }
  const fz = JSON.parse(wasm.session_frozen(state.sheet));
  const fc = fz.cols, fr = fz.rows;
  const frozenW = fc > 0 ? wasm.session_col_offset_px(state.sheet, fc) : 0;
  const frozenH = fr > 0 ? rowOffsetPx(fr) : 0;
  const bodyX0 = HW + frozenW, bodyY0 = HH + frozenH;
  state.freeze = { fc, fr, bodyX0, bodyY0 };

  const absX = frozenW + state.scrollX;
  const fsc = Math.max(fc, wasm.session_col_at_px(state.sheet, Math.round(absX)));
  const subX = absX - wasm.session_col_offset_px(state.sheet, fsc);
  const absY = frozenH + state.scrollY;
  const fsr = Math.max(fr, rowAtPx(absY));
  const subY = absY - rowOffsetPx(fsr);
  state.firstCol = fsc;
  state.firstRow = fsr;

  const colCap = Math.max(4, Math.ceil((v.w - bodyX0) / MIN_LINE) + 2);
  const rowCap = Math.max(4, Math.ceil((v.h - bodyY0) / MIN_LINE) + 2);
  const frozenColW = fc > 0 ? JSON.parse(wasm.session_col_px(state.sheet, 0, fc)) : [];
  const scrollColW = JSON.parse(wasm.session_col_px(state.sheet, fsc, colCap));
  geo.colIdx = []; geo.colW = [];
  for (let c = 0; c < fc; c++) { geo.colIdx.push(c); geo.colW.push(frozenColW[c]); }
  for (let i = 0; i < scrollColW.length; i++) { geo.colIdx.push(fsc + i); geo.colW.push(scrollColW[i]); }
  const frozenRowH = fr > 0 ? JSON.parse(wasm.session_row_px(state.sheet, 0, fr)) : [];
  const scrollRowH = JSON.parse(wasm.session_row_px(state.sheet, fsr, rowCap));
  geo.rowIdx = []; geo.rowH = [];
  for (let r = 0; r < fr; r++) { geo.rowIdx.push(r); geo.rowH.push(frozenRowH[r]); }
  for (let i = 0; i < scrollRowH.length; i++) { geo.rowIdx.push(fsr + i); geo.rowH.push(scrollRowH[i]); }

  if (state.resize) {
    const rz = state.resize;
    const idxArr = rz.axis === "col" ? geo.colIdx : geo.rowIdx;
    const wArr = rz.axis === "col" ? geo.colW : geo.rowH;
    for (let i = 0; i < idxArr.length; i++) {
      const idx = idxArr[i];
      const hit = rz.scope === "all" || (rz.scope === "band" ? idx >= (rz.b0 ?? 0) && idx <= (rz.b1 ?? -1) : idx === rz.index);
      if (hit) wArr[i] = rz.previewPx;
    }
  }

  const keepLines = (idx: number[], sizes: number[], origin: number, split: number, splitOrigin: number, limit: number, fallback: number): number => {
    let p = origin;
    let keep = 0;
    for (let i = 0; i < idx.length; i++) {
      if (i === split) p = splitOrigin;
      keep = i + 1;
      if (p >= limit) break;
      p += sizes[i] ?? fallback;
    }
    return keep;
  };
  const keepC = keepLines(geo.colIdx, geo.colW, HW, fc, bodyX0 - subX, v.w, COL_W);
  const keepR = keepLines(geo.rowIdx, geo.rowH, HH, fr, bodyY0 - subY, v.h, ROW_H);
  geo.colIdx.length = keepC; geo.colW.length = keepC;
  geo.rowIdx.length = keepR; geo.rowH.length = keepR;

  geo.colOf = new Map(); geo.colIdx.forEach((c, i) => geo.colOf.set(c, i));
  geo.rowOf = new Map(); geo.rowIdx.forEach((r, i) => geo.rowOf.set(r, i));

  const lastRowIdx = geo.rowIdx[geo.rowIdx.length - 1] ?? fsr;
  const lastColIdx = geo.colIdx[geo.colIdx.length - 1] ?? fsc;
  const firstColIdx = fc > 0 ? 0 : fsc;
  const edgeCol = fc > 0 ? -1 : fsc - 1;
  const edgeRow = fr > 0 ? -1 : fsr - 1;
  const axisBands = (frozenN: number, first: number, edge: number, last: number): [number, number][] => {
    if (frozenN <= 0) return [[Math.max(0, edge), last]];
    const bands: [number, number][] = [[0, Math.min(frozenN - 1, last)]];
    const bodyStart = first - 1 >= frozenN ? first - 1 : first;
    if (last >= bodyStart) bands.push([bodyStart, last]);
    return bands;
  };
  const rowBands = axisBands(fr, fsr, edgeRow, lastRowIdx);
  const colBands = axisBands(fc, fsc, edgeCol, lastColIdx);
  const drawnRowBands = (fr > 0 ? [[0, Math.min(fr - 1, lastRowIdx)], [fsr, lastRowIdx]] : [[fsr, lastRowIdx]])
    .filter(([a, b]) => b >= a);
  const bodyColStart = colBands[colBands.length - 1][0];
  edgeItems = [];
  geoItems = [];
  for (const it of JSON.parse(
    wasm.session_cells_bands(state.sheet, new Uint32Array(rowBands.flat()), new Uint32Array(colBands.flat())),
  ) as CellPaintItem[]) {
    if (it.c === edgeCol || it.r === edgeRow) { if (it.bd) edgeItems.push(it); }
    else geoItems.push(it);
  }
  contRuns = new Map();
  if (geoItems.some((it) => it.a === "cont")) {
    try {
      for (const [b0, b1] of drawnRowBands) {
        for (const run of JSON.parse(
          wasm.session_center_across_runs(state.sheet, b0, b1, firstColIdx, lastColIdx),
        )) contRuns.set(run.r + "," + run.c0, run);
      }
    } catch { }
  }
  try {
    const span = { left: null, right: null };
    for (const [b0, b1] of drawnRowBands) {
      const one = JSON.parse(wasm.session_spill_owners(state.sheet, b0, b1, fc > 0 ? bodyColStart : fsc, lastColIdx));
      if (one.left !== null) span.left = span.left === null ? one.left : Math.min(span.left, one.left);
      if (one.right !== null) span.right = span.right === null ? one.right : Math.max(span.right, one.right);
    }
    const gather = (a: number, b: number, fromLeft: boolean): void => {
      const nearest = new Map<number, CellPaintItem>();
      const pushed = new Set<CellPaintItem>();
      const fetched = JSON.parse(wasm.session_cells_bands(state.sheet, new Uint32Array(drawnRowBands.flat()), new Uint32Array([a, b]))) as CellPaintItem[];
      for (const it of fetched) {
        const held = nearest.get(it.r);
        if (held === undefined || (fromLeft ? it.c > held.c : it.c < held.c)) {
          nearest.set(it.r, it);
        }
      }
      for (const it of nearest.values()) {
        if (it.t && !it.n && !it.w && !it.cl && !it.shrink) { geoItems.push(it); pushed.add(it); }
      }
      if (fromLeft && contRuns.size) {
        for (const it of fetched) {
          if (contRuns.has(it.r + "," + it.c) && !pushed.has(it)) geoItems.push(it);
        }
      }
    };
    if (fc > 0) {
      const from = span.left === null ? null : Math.max(span.left, fc);
      if (from !== null && from <= bodyColStart - 1) gather(from, bodyColStart - 1, true);
    } else if (span.left !== null && fsc > 0) gather(span.left, fsc - 1, true);
    if (span.right !== null) gather(lastColIdx + 1, span.right, false);
  } catch { }
  if (contRuns.size) {
    const have = new Set(geoItems.map((it) => it.r + "," + it.c));
    for (const [key, run] of contRuns) {
      if (have.has(key)) continue;
      try {
        const label = (JSON.parse(wasm.session_cells(state.sheet, run.r, run.c0, run.r, run.c0)) as CellPaintItem[])
          .find((t) => t.r === run.r && t.c === run.c0);
        if (label) { geoItems.push(label); have.add(key); }
      } catch { }
    }
  }
  const pinnedRows = new Set();
  for (let i = 0; i < geo.rowIdx.length; ) {
    let j = i;
    while (j + 1 < geo.rowIdx.length && geo.rowIdx[j + 1] === geo.rowIdx[j] + 1) j++;
    const flags = JSON.parse(wasm.session_row_pinned(state.sheet, geo.rowIdx[i], j - i + 1)) as boolean[];
    flags.forEach((p, k) => { if (p) pinnedRows.add(geo.rowIdx[i] + k); });
    i = j + 1;
  }
  syncGrowth();
  for (let i = 0; i < geo.rowIdx.length; i++) {
    const row = geo.rowIdx[i];
    if (geo.rowH[i] <= 0 || pinnedRows.has(row) || row > growthCoveredTo) continue;
    const grow = growthByRow.get(row);
    if (grow && growthBase + grow > geo.rowH[i]) geo.rowH[i] = growthBase + grow;
  }
  if (growthCoveredTo !== Infinity) {
    for (const it of geoItems) {
      if (!it.t || it.r <= growthCoveredTo) continue;
      const ci = geo.colOf.get(it.c), ri = geo.rowOf.get(it.r);
      if (ci === undefined || ri === undefined) continue;
      if (geo.rowH[ri] <= 0 || pinnedRows.has(it.r)) continue;
      const needed = neededRowHeight(it, geo.colW[ci]);
      if (needed !== null && needed > geo.rowH[ri]) geo.rowH[ri] = needed;
    }
  }

  geo.colX = new Array(geo.colIdx.length);
  let x = HW; geo.cols = 0;
  for (let i = 0; i < geo.colIdx.length; i++) {
    if (i === fc) x = bodyX0 - subX;
    geo.colX[i] = x;
    if (x < v.w) geo.cols = i + 1;
    x += geo.colW[i] ?? COL_W;
  }
  geo.rowY = new Array(geo.rowIdx.length);
  let y = HH; geo.rows = 0;
  for (let i = 0; i < geo.rowIdx.length; i++) {
    if (i === fr) y = bodyY0 - subY;
    geo.rowY[i] = y;
    if (y < v.h) geo.rows = i + 1;
    y += geo.rowH[i] ?? ROW_H;
  }
  return v;
}

export let scrollMeta = { maxScrollY: 1, maxScrollX: 1, vSpan: 1, hSpan: 1 };

const trackSize = { h: 0, w: 0 };
export function invalidateTrackSize() { trackSize.h = 0; trackSize.w = 0; }

function updateScrollbars(v: { w: number; h: number }): void {
  if (!wasm) return;
  const b = usedBounds();
  const viewH = v.h - HH, viewW = v.w - HW;
  const contentH = Math.max(rowOffsetPx(Math.max(b.rows + 50, 100)), viewH + 200);
  const contentW = Math.max(
    wasm.session_col_offset_px(state.sheet, Math.max(b.cols + 12, 26)),
    viewW + 200,
  );
  vscroll.style.display = contentH > viewH + 1 ? "block" : "none";
  hscroll.style.display = "block";
  if (trackSize.h === 0 && vscroll.style.display !== "none") {
    trackSize.h = vscroll.clientHeight;
  }
  if (trackSize.w === 0) {
    trackSize.w = hscroll.clientWidth;
  }
  const trackH = trackSize.h, trackW = trackSize.w;
  const thumbH = Math.max(28, trackH * Math.min(1, viewH / contentH));
  const thumbW = Math.max(28, trackW * Math.min(1, viewW / contentW));
  const maxScrollY = Math.max(1, contentH - viewH);
  const maxScrollX = Math.max(1, contentW - viewW);
  const vSpan = Math.max(1, trackH - thumbH), hSpan = Math.max(1, trackW - thumbW);
  vthumb.style.height = thumbH + "px";
  vthumb.style.top = Math.min(vSpan, (state.scrollY / maxScrollY) * vSpan) + "px";
  hthumb.style.width = thumbW + "px";
  hthumb.style.left = Math.min(hSpan, (state.scrollX / maxScrollX) * hSpan) + "px";
  scrollMeta = { maxScrollY, maxScrollX, vSpan, hSpan };
}

export const colWAt = (col: number): number => { const i = geo.colOf.get(col); return i !== undefined ? geo.colW[i] : COL_W; };
export const rowHAt = (row: number): number => { const i = geo.rowOf.get(row); return i !== undefined ? geo.rowH[i] : ROW_H; };
export const colXAt = (col: number): number | undefined => { const i = geo.colOf.get(col); return i !== undefined ? geo.colX[i] : undefined; };
export const rowYAt = (row: number): number | undefined => { const i = geo.rowOf.get(row); return i !== undefined ? geo.rowY[i] : undefined; };
export const firstDrawnCol = () => geo.colIdx[0] ?? 0;
export const firstDrawnRow = () => geo.rowIdx[0] ?? 0;
export const firstBodyCol = () => geo.colIdx[state.freeze.fc] ?? state.firstCol;
export const firstBodyRow = () => geo.rowIdx[state.freeze.fr] ?? state.firstRow;

function setHeaderCollapsed(_collapsed: boolean): void {
  resize();
}

export function draw() {
  const v = measure();
  ctx.clearRect(0, 0, v.w, v.h);
  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, v.w, v.h);

  const rectSel = selRect();
  let sX, sY;
  if (state.selKind === "all") {
    sX = { x: HW, w: v.w - HW };
    sY = { y: HH, h: v.h - HH };
  } else if (state.selKind === "rows") {
    sX = { x: HW, w: v.w - HW };
    sY = spanY(rectSel.r0, rectSel.r1, v);
  } else if (state.selKind === "cols") {
    sX = spanX(rectSel.c0, rectSel.c1, v);
    sY = { y: HH, h: v.h - HH };
  } else {
    sX = spanX(rectSel.c0, rectSel.c1, v);
    sY = spanY(rectSel.r0, rectSel.r1, v);
  }

  const F = state.freeze;
  const nCol = geo.colX.length, nRow = geo.rowY.length;
  const splitC = Math.min(F.fc, nCol), splitR = Math.min(F.fr, nRow);
  const quads = F.fc || F.fr
    ? [
        { x: HW, y: HH, w: F.bodyX0 - HW, h: F.bodyY0 - HH, ci0: 0, ci1: splitC, ri0: 0, ri1: splitR },
        { x: F.bodyX0, y: HH, w: v.w - F.bodyX0, h: F.bodyY0 - HH, ci0: splitC, ci1: nCol, ri0: 0, ri1: splitR },
        { x: HW, y: F.bodyY0, w: F.bodyX0 - HW, h: v.h - F.bodyY0, ci0: 0, ci1: splitC, ri0: splitR, ri1: nRow },
        { x: F.bodyX0, y: F.bodyY0, w: v.w - F.bodyX0, h: v.h - F.bodyY0, ci0: splitC, ci1: nCol, ri0: splitR, ri1: nRow },
      ].filter((q) => q.w > 0 && q.h > 0)
    : [{ x: HW, y: HH, w: Math.max(0, v.w - HW), h: Math.max(0, v.h - HH), ci0: 0, ci1: nCol, ri0: 0, ri1: nRow }];

  let gridHidden = false;
  try { gridHidden = wasm && wasm.session_gridlines_hidden(state.sheet); } catch {}
  for (const q of quads) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(q.x, q.y, q.w, q.h);
    ctx.clip();
    if (gridHidden) { ctx.restore(); continue; }
    ctx.strokeStyle = colors.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = q.ci0; i <= q.ci1; i++) {
      if (i === q.ci1 && q.ci1 === splitC && (F.fc || F.fr)) continue;
      const x = Math.floor(i < geo.colX.length ? geo.colX[i] : v.w) + 0.5;
      ctx.moveTo(x, q.y);
      ctx.lineTo(x, q.y + q.h);
    }
    for (let i = q.ri0; i <= q.ri1; i++) {
      if (i === q.ri1 && q.ri1 === splitR && (F.fc || F.fr)) continue;
      const y = Math.floor(i < geo.rowY.length ? geo.rowY[i] : v.h) + 0.5;
      ctx.moveTo(q.x, y);
      ctx.lineTo(q.x + q.w, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(HW, HH, Math.max(0, v.w - HW), Math.max(0, v.h - HH));
  ctx.clip();

  const lastCol = (geo.colIdx[geo.colIdx.length - 1] ?? state.firstCol) + 1;
  const items = geoItems;
  sheetMerges = wasm ? JSON.parse(wasm.session_merges(state.sheet)) : [];

  const frozen = F.fc || F.fr;
  const withQuad = (row: number, col: number, fn: () => void): void => {
    if (!frozen) { fn(); return; }
    const q = quadClip(row, col, v);
    ctx.save();
    ctx.beginPath();
    ctx.rect(q.x, q.y, q.w, q.h);
    ctx.clip();
    fn();
    ctx.restore();
  };
  const perQuad = (fn: () => void): void => {
    if (!frozen) { fn(); return; }
    for (const q of quads) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(q.x, q.y, q.w, q.h);
      ctx.clip();
      fn();
      ctx.restore();
    }
  };
  function mergeSlices(m: CellRect) {
    const clipRect = { x: HW, y: HH, w: v.w - HW, h: v.h - HH };
    if (!frozen) {
      return [{
        clip: clipRect, anchor: true,
        x: fscreenX(m.c0), y: fscreenY(m.r0),
        w: fscreenXEnd(m.c1) - fscreenX(m.c0), h: fscreenYEnd(m.r1) - fscreenY(m.r0),
      }];
    }
    const xs = [], ys = [];
    if (m.c0 < F.fc) {
      const x = fscreenX(m.c0);
      xs.push({ x, w: Math.min(fscreenXEnd(Math.min(m.c1, F.fc - 1)), F.bodyX0) - x, c0: HW, c1: F.bodyX0, anchor: true });
    }
    if (m.c1 >= F.fc) {
      const x = fscreenX(Math.max(m.c0, F.fc));
      xs.push({ x, w: fscreenXEnd(m.c1) - x, c0: F.bodyX0, c1: v.w, anchor: m.c0 >= F.fc });
    }
    if (m.r0 < F.fr) {
      const y = fscreenY(m.r0);
      ys.push({ y, h: Math.min(fscreenYEnd(Math.min(m.r1, F.fr - 1)), F.bodyY0) - y, r0: HH, r1: F.bodyY0, anchor: true });
    }
    if (m.r1 >= F.fr) {
      const y = fscreenY(Math.max(m.r0, F.fr));
      ys.push({ y, h: fscreenYEnd(m.r1) - y, r0: F.bodyY0, r1: v.h, anchor: m.r0 >= F.fr });
    }
    const out = [];
    for (const sx of xs) {
      for (const sy of ys) {
        if (sx.w <= 0 || sy.h <= 0 || sx.c1 <= sx.c0 || sy.r1 <= sy.r0) continue;
        out.push({
          clip: { x: sx.c0, y: sy.r0, w: sx.c1 - sx.c0, h: sy.r1 - sy.r0 },
          anchor: sx.anchor && sy.anchor,
          x: sx.x, y: sy.y, w: sx.w, h: sy.h,
        });
      }
    }
    return out;
  }
  const withSliceClip = (s: { clip: ScreenRect }, fn: () => void): void => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(s.clip.x, s.clip.y, s.clip.w, s.clip.h);
    ctx.clip();
    fn();
    ctx.restore();
  };

  drawImages();
  drawCharts(withQuad);

  if (wasm) {
    let brk: { rows: number[]; cols: number[] } = { rows: [], cols: [] };
    try { brk = JSON.parse(wasm.session_page_breaks(state.sheet)); } catch {}
    if (brk.rows.length || brk.cols.length) {
      ctx.save();
      ctx.strokeStyle = colors.accent;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      for (const r of brk.rows) {
        const y = rowYAt(r);
        if (y === undefined) continue;
        ctx.beginPath();
        ctx.moveTo(HW, y + 0.5);
        ctx.lineTo(canvas.clientWidth, y + 0.5);
        ctx.stroke();
      }
      for (const c of brk.cols) {
        const x = colXAt(c);
        if (x === undefined) continue;
        ctx.beginPath();
        ctx.moveTo(x + 0.5, HH);
        ctx.lineTo(x + 0.5, canvas.clientHeight);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  refreshFilterInfo();
  tablesInView = [];
  if (wasm) {
    try { tablesInView = JSON.parse(wasm.session_tables(state.sheet)); } catch {}
    for (const t of tablesInView) {
      for (let r = t.r0; r <= t.r1; r++) {
        const ry = rowYAt(r);
        if (ry === undefined) continue;
        const rh = rowHAt(r);
        const isHeader = (t.headers ?? 0) > 0 && r === t.r0;
        const isTotals = (t.totals ?? 0) > 0 && r === t.r1;
        const dataIndex = r - t.r0 - ((t.headers ?? 0) > 0 ? 1 : 0);
        const banded = t.stripes && !isHeader && !isTotals && dataIndex % 2 === 1;
        for (let c = t.c0; c <= t.c1; c++) {
          const cx = colXAt(c);
          if (cx === undefined) continue;
          const cw = colWAt(c);
          const colBanded = t.colStripes && (c - t.c0) % 2 === 1;
          const emphasised = (t.firstCol && c === t.c0) || (t.lastCol && c === t.c1);
          const fill = (isHeader || isTotals)
            ? "#" + t.headerFill
            : (banded || colBanded || emphasised) ? "#" + t.bandFill : "#" + t.bodyFill;
          withQuad(r, c, () => { ctx.fillStyle = fill; ctx.fillRect(cx, ry, cw, rh); });
        }
        if (isHeader || isTotals) {
          const y = isHeader ? ry + rh - 1 : ry;
          for (let c = t.c0; c <= t.c1; c++) {
            const cx = colXAt(c);
            if (cx === undefined) continue;
            withQuad(r, c, () => {
              ctx.fillStyle = "#" + t.border;
              ctx.fillRect(cx, y, colWAt(c), 1);
            });
          }
        }
      }
    }
  }

  ctx.textBaseline = "middle";
  const bar = dataBarStyle();
  for (const it of items) {
    if (it.bar === undefined) continue;
    const bx = colXAt(it.c), by = rowYAt(it.r);
    if (bx === undefined || by === undefined) continue;
    const bw = Math.max(0, (colWAt(it.c) - 2 * bar.padX) * it.bar);
    withQuad(it.r, it.c, () => {
      ctx.fillStyle = "#" + (it.barc || bar.defaultColor);
      ctx.globalAlpha = bar.alpha;
      ctx.fillRect(bx + bar.padX, by + bar.padY, bw, rowHAt(it.r) - 2 * bar.padY);
      ctx.globalAlpha = 1;
    });
  }
  for (const it of items) {
    if (!it.bg && !it.grad) continue;
    const x = colXAt(it.c);
    const y = rowYAt(it.r);
    if (x === undefined || y === undefined) continue;
    const w = colWAt(it.c) - 1, h = rowHAt(it.r) - 1;
    withQuad(it.r, it.c, () => {
      if (it.grad) {
        const rad = ((it.grad.deg || 0) * Math.PI) / 180;
        const g = ctx.createLinearGradient(
          x + 1, y + 1,
          x + 1 + Math.cos(rad) * w, y + 1 + Math.sin(rad) * h,
        );
        for (const stop of it.grad.stops) {
          g.addColorStop(Math.min(1, Math.max(0, stop.p)), "#" + stop.c);
        }
        ctx.fillStyle = g;
        ctx.fillRect(x + 1, y + 1, w, h);
        return;
      }
      if (it.pat) {
        ctx.fillStyle = it.bg2 ? "#" + it.bg2 : colors.bg;
        ctx.fillRect(x + 1, y + 1, w, h);
        const PAT_DENSITY: Record<string, number> = { gray125: 0.125, gray0625: 0.0625, lightGray: 0.25,
          mediumGray: 0.5, darkGray: 0.75, lightGrid: 0.25, lightTrellis: 0.3,
          darkGrid: 0.6, darkTrellis: 0.65 };
        const density = PAT_DENSITY[it.pat] ?? 0.4;
        ctx.save();
        ctx.globalAlpha = density;
        ctx.fillStyle = "#" + it.bg;
        ctx.fillRect(x + 1, y + 1, w, h);
        ctx.restore();
        return;
      }
      ctx.fillStyle = "#" + it.bg;
      ctx.fillRect(x + 1, y + 1, w, h);
    });
  }
  if (state.selKind !== "none") {
    for (const q of quads) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(q.x, q.y, q.w, q.h);
      ctx.clip();
      ctx.fillStyle = colors.sel;
      ctx.fillRect(sX.x, sY.y, sX.w, sY.h);
      for (const rg of state.ranges) {
        const ex = spanX(rg.c0, rg.c1, v), ey = spanY(rg.r0, rg.r1, v);
        ctx.fillRect(ex.x, ey.y, ex.w, ey.h);
      }
      ctx.restore();
    }
  }

  const mergesByRow = new Map<number, CellRect[]>();
  for (const m of sheetMerges) {
    for (const r of geo.rowIdx) {
      if (r < m.r0 || r > m.r1) continue;
      const list = mergesByRow.get(r);
      if (list) list.push(m);
      else mergesByRow.set(r, [m]);
    }
  }
  const drawnMergeAt = (r: number, c: number): CellRect | undefined => mergesByRow.get(r)?.find((m) => c >= m.c0 && c <= m.c1);

  const occupied = new Set<string>();
  for (const it of items) if (it.t) occupied.add(it.r + "," + it.c);
  for (const [r, list] of mergesByRow) {
    for (const c of geo.colIdx) {
      if (list.some((m) => c >= m.c0 && c <= m.c1)) occupied.add(r + "," + c);
    }
  }
  const blocks = (r: number, c: number): boolean => occupied.has(r + "," + c) || drawnMergeAt(r, c) !== undefined;
  for (const it of items) {
    if (!it.t) continue;
    if (drawnMergeAt(it.r, it.c)) continue;
    const yTop = rowYAt(it.r);
    if (yTop === undefined) continue;
    const drawnHere = geo.colOf.has(it.c);
    if (!drawnHere && (it.w || it.cl || it.shrink)) continue;
    const x = drawnHere ? (colXAt(it.c) ?? fscreenX(it.c)) : fscreenX(it.c);
    const cellW = drawnHere ? colWAt(it.c) : fscreenXEnd(it.c) - x;
    const arrowW = filterArrowReserve(it.r, it.c, cellW);
    const w = Math.max(0, cellW - arrowW);
    const h = rowHAt(it.r);
    const y = textY(it, yTop, h, cellLineH(it));
    ctx.font = cellFont(it);
    const mode = it.a;
    const align =
      mode === "r" ? "right" : mode === "c" || mode === "cont" ? "center" : "left";

    if (it.w) {
      const lh = cellLineH(it);
      const lines = wrapLines(it, w - 8);
      ctx.save();
      if (frozen) { const q = quadClip(it.r, it.c, v); ctx.beginPath(); ctx.rect(q.x, q.y, q.w, q.h); ctx.clip(); }
      ctx.beginPath();
      ctx.rect(x, yTop, w, h);
      ctx.clip();
      ctx.font = cellFont(it);
      ctx.fillStyle = cellFg(it);
      const ind = (it.in || 0) * INDENT_PX;
      const tx = align === "right" ? x + w - 5 - ind : align === "center" ? x + w / 2 : x + 5 + ind;
      ctx.textAlign = align;
      const block = lines.length * lh;
      const spread = it.va === "vj" || it.va === "vd";
      const slack = Math.max(0, h - 6 - block);
      const gaps = it.va === "vd" ? lines.length + 1 : Math.max(1, lines.length - 1);
      const step = spread && lines.length > 1 ? slack / gaps : 0;
      let ly =
        (spread
          ? yTop + 3 + (it.va === "vd" ? step : 0)
          : it.va === "t"
            ? yTop + 3
            : it.va === "b"
              ? yTop + h - block - 3
              : yTop + Math.max(0, (h - block) / 2)) + lh / 2;
      const stretch = mode === "just" || mode === "dist";
      lines.forEach((ln, i) => {
        const last = i === lines.length - 1;
        if (stretch && !(last && mode === "just")) {
          drawStretched(ln, x + 5 + ind, w - 10 - ind, ly);
        } else {
          ctx.fillText(ln, tx, ly);
        }
        ly += lh + step;
      });
      ctx.restore();
      continue;
    }
    if (it.rot) {
      ctx.save();
      if (frozen) { const q = quadClip(it.r, it.c, v); ctx.beginPath(); ctx.rect(q.x, q.y, q.w, q.h); ctx.clip(); }
      ctx.beginPath();
      ctx.rect(x, yTop, w, h);
      ctx.clip();
      ctx.fillStyle = cellFg(it);
      ctx.textAlign = "center";
      if (it.rot === 255) {
        const lh = cellLineH(it);
        const chars = [...String(it.t)];
        let sy = yTop + lh / 2 + 2;
        for (const ch of chars) {
          if (sy > yTop + h) break;
          ctx.fillText(ch, x + w / 2, sy);
          sy += lh;
        }
      } else {
        const deg = it.rot <= 90 ? -it.rot : it.rot - 90;
        ctx.translate(x + w / 2, yTop + h / 2);
        ctx.rotate((deg * Math.PI) / 180);
        ctx.fillText(String(it.t), 0, 0);
      }
      ctx.restore();
      continue;
    }
    if (mode === "fill") {
      const unit = textWidth(ctx.font, String(it.t));
      ctx.save();
      if (frozen) { const q = quadClip(it.r, it.c, v); ctx.beginPath(); ctx.rect(q.x, q.y, q.w, q.h); ctx.clip(); }
      ctx.beginPath();
      ctx.rect(x, yTop, w, h);
      ctx.clip();
      ctx.fillStyle = cellFg(it);
      ctx.textAlign = "left";
      if (unit > 0.5) {
        for (let fx = x + 5; fx < x + w; fx += unit) ctx.fillText(String(it.t), fx, y);
      }
      ctx.restore();
      continue;
    }
    if (mode === "cont") {
      let last = contRuns.get(it.r + "," + it.c)?.c1 ?? it.c;
      if (F.fc > 0 && it.c < F.fc) last = Math.min(last, F.fc - 1);
      const spanR = fscreenXEnd(last);
      ctx.save();
      if (frozen) { const q = quadClip(it.r, it.c, v); ctx.beginPath(); ctx.rect(q.x, q.y, q.w, q.h); ctx.clip(); }
      ctx.beginPath();
      ctx.rect(x, yTop, spanR - x, h);
      ctx.clip();
      ctx.fillStyle = cellFg(it);
      ctx.textAlign = "center";
      ctx.fillText(String(it.t), (x + spanR) / 2, y);
      ctx.restore();
      continue;
    }
    let supShift = 0;
    if (it.sup) {
      const px = Math.max(6, cellPx(it) * 0.72);
      const weight = it.b ? "600 " : "";
      const slant = it.i ? "italic " : "";
      ctx.font = `${slant}${weight}${px}px ${fontStack(it.fn)}`;
      supShift = it.sup === "superscript" ? -cellPx(it) * 0.32 : cellPx(it) * 0.18;
    }
    let text = String(it.t);
    let tw = it.runs ? runsWidth(it) : textWidth(ctx.font, text);

    const inFrozenCols = F.fc > 0 && it.c < F.fc;
    const spillLo = inFrozenCols ? 0 : Math.max(state.firstCol, F.fc);
    const spillHi = inFrozenCols ? F.fc : lastCol;
    let clipL = x, clipR = x + w;
    if (arrowW && !it.runs && tw > w - 8) {
      const room = Math.max(0, w - 8);
      let cut = Math.min(text.length, Math.max(0, Math.floor((room / tw) * text.length)));
      while (cut > 0 && ctx.measureText(text.slice(0, cut) + "…").width > room) cut -= 1;
      while (cut < text.length && ctx.measureText(text.slice(0, cut + 1) + "…").width <= room) cut += 1;
      text = cut > 0 ? text.slice(0, cut) + "…" : "";
      tw = ctx.measureText(text).width;
    }
    const fitted = it.n && it.gv !== undefined && !it.shrink && tw > w - 8
      ? fitGeneral(ctx.font, it.gv, text, w - 8)
      : null;
    if (fitted !== null) {
      text = fitted;
      tw = textWidth(ctx.font, text);
    } else if (it.n && tw > w - 8) {
      const hashW = textWidth(ctx.font, "#") || 1;
      text = "#".repeat(Math.max(1, Math.floor((w - 8) / hashW)));
      tw = textWidth(ctx.font, text);
    } else if (!it.cl && !it.shrink && tw > w - 8) {
      if (align !== "right") {
        let c = it.c;
        while (clipR - x < tw + 8 && c + 1 < spillHi && !blocks(it.r, c + 1)) {
          c += 1;
          clipR = fscreenXEnd(c);
        }
      }
      if (align !== "left") {
        let c = it.c;
        while (x + w - clipL < tw + 8 && c - 1 >= spillLo && !blocks(it.r, c - 1)) {
          c -= 1;
          clipL = fscreenX(c);
        }
      }
    }

    ctx.save();
    if (frozen) { const q = quadClip(it.r, it.c, v); ctx.beginPath(); ctx.rect(q.x, q.y, q.w, q.h); ctx.clip(); }
    ctx.beginPath();
    ctx.rect(clipL, yTop, clipR - clipL, h);
    ctx.clip();
    if (it.shrink && tw > w - 8) {
      const scale = Math.max(0.4, (w - 8) / tw);
      const px = Math.max(5, cellPx(it) * scale);
      const weight = it.b ? "600 " : "";
      const slant = it.i ? "italic " : "";
      ctx.font = `${slant}${weight}${px}px ${fontStack(it.fn)}`;
      tw = textWidth(ctx.font, text);
    }
    ctx.fillStyle = cellFg(it);
    let tx;
    const ind = (it.in || 0) * INDENT_PX;
    if (align === "right") { ctx.textAlign = "right"; tx = x + w - 5 - ind; }
    else if (align === "center") { ctx.textAlign = "center"; tx = x + w / 2; }
    else { ctx.textAlign = "left"; tx = x + 5 + ind; }
    if (it.runs && text === it.t) {
      const total = runsWidth(it);
      const startX = align === "right" ? tx - total : align === "center" ? tx - total / 2 : tx;
      const savedAlign = ctx.textAlign;
      ctx.textAlign = "left";
      drawRuns(it, startX, y);
      ctx.textAlign = savedAlign;
      ctx.restore();
      continue;
    }
    ctx.fillText(text, tx, y + supShift);
    if (it.u || it.st) {
      const lw = Math.min(tw, clipR - clipL - 8);
      const lx = align === "right" ? tx - lw : align === "center" ? tx - lw / 2 : tx;
      ctx.strokeStyle = ctx.fillStyle;
      ctx.lineWidth = 1;
      if (it.u) {
        ctx.beginPath();
        ctx.moveTo(lx, y + 7.5);
        ctx.lineTo(lx + lw, y + 7.5);
        ctx.stroke();
        if (it.uk === "double" || it.uk === "doubleAccounting") {
          ctx.beginPath();
          ctx.moveTo(lx, y + 10.5);
          ctx.lineTo(lx + lw, y + 10.5);
          ctx.stroke();
        }
      }
      if (it.st) { ctx.beginPath(); ctx.moveTo(lx, y); ctx.lineTo(lx + lw, y); ctx.stroke(); }
    }
    ctx.restore();
  }

  if (tablesInView.length) drawTableOutlines(withQuad, tablesInView, geo);

  const edgeC = firstBodyCol() - 1 >= F.fc ? firstBodyCol() - 1 : -1;
  const edgeR = firstBodyRow() - 1 >= F.fr ? firstBodyRow() - 1 : -1;
  const borderX = (c: number): number | undefined => colXAt(c) ?? (c === edgeC ? fscreenX(c) : undefined);
  const borderY = (r: number): number | undefined => rowYAt(r) ?? (r === edgeR ? fscreenY(r) : undefined);
  const bordered = [];
  let e = 0;
  for (const it of items) {
    if (!it.bd) continue;
    const inX = geo.colOf.has(it.c) || (F.fc > 0 && it.c === edgeC);
    const inY = geo.rowOf.has(it.r) || (F.fr > 0 && it.r === edgeR);
    if (!inX || !inY) continue;
    while (e < edgeItems.length && (edgeItems[e].r < it.r || (edgeItems[e].r === it.r && edgeItems[e].c < it.c))) {
      bordered.push(edgeItems[e++]);
    }
    bordered.push(it);
  }
  while (e < edgeItems.length) bordered.push(edgeItems[e++]);
  for (const it of bordered) {
    const x = borderX(it.c);
    const yTop = borderY(it.r);
    if (x === undefined || yTop === undefined) continue;
    const w = colXAt(it.c) !== undefined ? colWAt(it.c) : fscreenXEnd(it.c) - x;
    const h = rowYAt(it.r) !== undefined ? rowHAt(it.r) : fscreenYEnd(it.r) - yTop;
    const bd = it.bd;
    if (!bd) continue;
    withQuad(it.r, it.c, () => {
      drawEdge(bd.l, x, yTop, x, yTop + h);
      drawEdge(bd.r, x + w, yTop, x + w, yTop + h);
      drawEdge(bd.t, x, yTop, x + w, yTop);
      drawEdge(bd.b, x, yTop + h, x + w, yTop + h);
      if (bd.d) {
        if (bd.dd) drawEdge(bd.d, x, yTop, x + w, yTop + h);
        if (bd.du) drawEdge(bd.d, x, yTop + h, x + w, yTop);
      }
    });
  }

  for (const m of sheetMerges) {
    let it = items.find((t) => t.r === m.r0 && t.c === m.c0);
    let anchorFetched = it !== undefined;
    const anchorItem = () => {
      if (!anchorFetched) {
        anchorFetched = true;
        try { it = (JSON.parse(wasm.session_cells(state.sheet, m.r0, m.c0, m.r0, m.c0)) as CellPaintItem[]).find((t) => t.r === m.r0 && t.c === m.c0); } catch { it = undefined; }
      }
      return it;
    };
    const selected = mergeInSel(m);
    for (const s of mergeSlices(m)) {
      const { x: mx, y: my, w: mw, h: mh } = s;
      if (mx > v.w || my > v.h || mx + mw < HW || my + mh < HH) continue;
      anchorItem();
      withSliceClip(s, () => {
        ctx.fillStyle = it && it.bg ? "#" + it.bg : colors.bg;
        ctx.fillRect(mx, my, mw, mh);
        if (selected) { ctx.fillStyle = colors.sel; ctx.fillRect(mx, my, mw, mh); }
        ctx.strokeStyle = colors.grid;
        ctx.lineWidth = 1;
        ctx.strokeRect(Math.floor(mx) + 0.5, Math.floor(my) + 0.5, Math.round(mw) - 1, Math.round(mh) - 1);
        if (it && it.t && s.anchor) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(mx, my, mw, mh);
          ctx.clip();
          ctx.font = cellFont(it);
          ctx.fillStyle = cellFg(it);
          const al = it.a === "r" ? "right" : it.a === "c" ? "center" : "left";
          ctx.textAlign = al;
          const tx = al === "right" ? mx + mw - 5 : al === "center" ? mx + mw / 2 : mx + 5;
          ctx.fillText(String(it.t), tx, my + mh / 2);
          ctx.restore();
        }
      });
    }
  }

  if (findState.matches.length && findState.open) {
    ctx.fillStyle = colors.findHit;
    for (const m of findState.matches) {
      if (m.s !== undefined && m.s !== state.sheet) continue;
      const hx = colXAt(m.c), hy = rowYAt(m.r);
      if (hx === undefined || hy === undefined) continue;
      withQuad(m.r, m.c, () => ctx.fillRect(hx + 1, hy + 1, colWAt(m.c) - 1, rowHAt(m.r) - 1));
    }
  }

  if (refSpans.length) {
    ctx.lineWidth = 1.5;
    ctx.setLineDash([]);
    refSpans.forEach((r, i) => {
      if (r.sh) return;
      const rx = spanX(r.c0, r.c1, v), ry = spanY(r.r0, r.r1, v);
      if (rx.w <= 0 || ry.h <= 0) return;
      ctx.strokeStyle = REF_COLORS[i % REF_COLORS.length];
      perQuad(() => ctx.strokeRect(rx.x + 0.75, ry.y + 0.75, rx.w - 1.5, ry.h - 1.5));
    });
  }

  ctx.strokeStyle = colors.accent;
  ctx.lineWidth = 2;
  const singleCell = rectSel.r0 === rectSel.r1 && rectSel.c0 === rectSel.c1;
  if (state.selKind === "cells" && !singleCell && sX.w > 0 && sY.h > 0) {
    perQuad(() => ctx.strokeRect(sX.x + 1, sY.y + 1, sX.w - 1, sY.h - 1));
  }
  const fm = mergeAt(state.sel.row, state.sel.col);
  if (fm) {
    for (const s of mergeSlices(fm)) {
      withSliceClip(s, () => {
        ctx.strokeStyle = colors.accent;
        ctx.lineWidth = 2;
        ctx.strokeRect(s.x + 1, s.y + 1, s.w - 1, s.h - 1);
      });
    }
  } else {
    withQuad(state.sel.row, state.sel.col, () => {
      ctx.strokeStyle = colors.accent;
      ctx.lineWidth = 2;
      const fx = colXAt(state.sel.col);
      const fy = rowYAt(state.sel.row);
      if (fx !== undefined && fy !== undefined) {
        ctx.strokeRect(fx + 1, fy + 1, colWAt(state.sel.col) - 1, rowHAt(state.sel.row) - 1);
      }
    });
  }

  if (clipMarch && clipMarch.sheet === state.sheet) {
    const mx = spanX(clipMarch.c0, clipMarch.c1, v), my = spanY(clipMarch.r0, clipMarch.r1, v);
    if (mx.w > 1 && my.h > 1) {
      ctx.save();
      ctx.strokeStyle = colors.accent;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 3]);
      ctx.lineDashOffset = -marchOffset;
      perQuad(() => ctx.strokeRect(mx.x + 0.75, my.y + 0.75, mx.w - 1.5, my.h - 1.5));
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  if (state.fill && state.fill.dst) {
    const d = state.fill.dst;
    const dx = spanX(d.c0, d.c1, v), dy = spanY(d.r0, d.r1, v);
    ctx.strokeStyle = colors.accent;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 3]);
    perQuad(() => ctx.strokeRect(dx.x + 0.5, dy.y + 0.5, dx.w - 1, dy.h - 1));
    ctx.setLineDash([]);
  }

  fillHandleRect = null;
  if (state.selKind === "cells" && !state.fill) {
    const hc = colXAt(rectSel.c1), hr = rowYAt(rectSel.r1);
    if (hc !== undefined && hr !== undefined) {
      const hx = hc + colWAt(rectSel.c1), hy = hr + rowHAt(rectSel.r1);
      if (!(coarsePrimaryPointer() && touchHandlesOn())) {
        withQuad(rectSel.r1, rectSel.c1, () => {
          ctx.fillStyle = colors.accent;
          ctx.fillRect(hx - 3, hy - 3, 6, 6);
          ctx.strokeStyle = colors.bg;
          ctx.lineWidth = 1;
          ctx.strokeRect(hx - 3.5, hy - 3.5, 7, 7);
        });
      }
      fillHandleRect = { x: hx, y: hy };
    }
  }

  touchHandles = { tl: null, br: null };
  if (touchHandlesOn() && state.selKind === "cells" && !state.fill) {
    const pen = (row: number, col: number, x: number, y: number): { x: number; y: number } => {
      const q = quadClip(row, col, v);
      return {
        x: Math.min(Math.max(x, q.x + TOUCH_HANDLE_R), q.x + q.w - TOUCH_HANDLE_R),
        y: Math.min(Math.max(y, q.y + TOUCH_HANDLE_R), q.y + q.h - TOUCH_HANDLE_R),
      };
    };
    const x0 = colXAt(rectSel.c0), y0 = rowYAt(rectSel.r0);
    const x1 = colXAt(rectSel.c1), y1 = rowYAt(rectSel.r1);
    if (x0 !== undefined && y0 !== undefined) {
      touchHandles.tl = pen(rectSel.r0, rectSel.c0, x0 - TOUCH_HANDLE_R, y0 - TOUCH_HANDLE_R);
    }
    if (x1 !== undefined && y1 !== undefined) {
      touchHandles.br = pen(
        rectSel.r1, rectSel.c1,
        x1 + colWAt(rectSel.c1) + TOUCH_HANDLE_R,
        y1 + rowHAt(rectSel.r1) + TOUCH_HANDLE_R,
      );
    }
    const dot = (h: { x: number; y: number } | null, row: number, col: number): void => {
      if (!h) return;
      withQuad(row, col, () => {
        ctx.beginPath();
        ctx.arc(h.x, h.y, TOUCH_HANDLE_R, 0, Math.PI * 2);
        ctx.fillStyle = colors.accent;
        ctx.fill();
        ctx.strokeStyle = colors.bg;
        ctx.lineWidth = 2;
        ctx.stroke();
      });
    };
    dot(touchHandles.tl, rectSel.r0, rectSel.c0);
    dot(touchHandles.br, rectSel.r1, rectSel.c1);
  }

  drawFilterButtons(withQuad);
  drawTraceArrows(withQuad);

  validationChevron = null;
  if (wasm && state.selKind === "cells" && !state.fill) {
    let vals = null;
    try { const vj = wasm.session_validation_at(state.sheet, state.sel.row, state.sel.col); if (vj !== "null") vals = JSON.parse(vj); } catch {}
    const cx = colXAt(state.sel.col), cy = rowYAt(state.sel.row);
    if (vals && cx !== undefined && cy !== undefined) {
      const cw = colWAt(state.sel.col), ch = rowHAt(state.sel.row);
      const bw = 17, bx = cx + cw, by = cy;
      withQuad(state.sel.row, state.sel.col, () => {
        ctx.fillStyle = colors.accent;
        ctx.fillRect(bx, by, bw, ch);
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.6; ctx.lineJoin = "round";
        const mx = bx + bw / 2, my = by + ch / 2;
        ctx.beginPath();
        ctx.moveTo(mx - 4, my - 2); ctx.lineTo(mx, my + 2.5); ctx.lineTo(mx + 4, my - 2);
        ctx.stroke();
      });
      validationChevron = { x: bx, y: by, w: bw, h: ch, values: vals };
    }
  }

  refreshValidationPrompt();

  errorCells = new Set();
  numericTextCells = new Set();
  for (const it of items) {
    if (!it.er && !it.nt) continue;
    if (it.er) errorCells.add(it.r + "," + it.c);
    if (it.nt) numericTextCells.add(it.r + "," + it.c);
    const ex = colXAt(it.c), ey = rowYAt(it.r);
    if (ex === undefined || ey === undefined) continue;
    withQuad(it.r, it.c, () => {
      ctx.fillStyle = ERROR_FLAG_COLOR;
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex + 7, ey);
      ctx.lineTo(ex, ey + 7);
      ctx.closePath();
      ctx.fill();
    });
  }

  linkCells = new Set();
  if (wasm) {
    const lr0 = geo.rowIdx[0] ?? state.firstRow, lc0 = geo.colIdx[0] ?? state.firstCol;
    const lr1 = geo.rowIdx[geo.rowIdx.length - 1] ?? lr0;
    const lc1 = geo.colIdx[geo.colIdx.length - 1] ?? lc0;
    let links = [];
    try { links = JSON.parse(wasm.session_hyperlink_cells(state.sheet, lr0, lc0, lr1, lc1)); } catch {}
    for (const lk of links) {
      linkCells.add(lk.r + "," + lk.c);
      const lx = colXAt(lk.c), ly = rowYAt(lk.r);
      if (lx === undefined || ly === undefined) continue;
      const lw = colWAt(lk.c), lh = rowHAt(lk.r);
      withQuad(lk.r, lk.c, () => {
        ctx.strokeStyle = getComputedStyle(mistySheetsThemeHost)
          .getPropertyValue("--misty-sheets-accent-color").trim() || "#3b82f6";
        ctx.lineWidth = 1;
        ctx.beginPath();
        const baseline = ly + lh - Math.max(4, Math.round(lh * 0.22));
        ctx.moveTo(lx + 3, baseline + 0.5);
        ctx.lineTo(lx + lw - 3, baseline + 0.5);
        ctx.stroke();
      });
    }
  }

  commentCells = new Set();
  if (wasm) {
    const r0 = geo.rowIdx[0] ?? state.firstRow, c0 = geo.colIdx[0] ?? state.firstCol;
    const r1 = geo.rowIdx[geo.rowIdx.length - 1] ?? r0, c1 = geo.colIdx[geo.colIdx.length - 1] ?? c0;
    let cmts = [];
    try { cmts = JSON.parse(wasm.session_comments(state.sheet, r0, c0, r1, c1)); } catch {}
    for (const cm of cmts) {
      commentCells.add(cm.r + "," + cm.c);
      const cx = colXAt(cm.c), cy = rowYAt(cm.r);
      if (cx === undefined || cy === undefined) continue;
      const cw = colWAt(cm.c);
      withQuad(cm.r, cm.c, () => {
        ctx.fillStyle = NOTE_MARK_COLOR;
        ctx.beginPath();
        ctx.moveTo(cx + cw - 7, cy); ctx.lineTo(cx + cw, cy); ctx.lineTo(cx + cw, cy + 7);
        ctx.closePath(); ctx.fill();
      });
    }
  }
  ctx.restore();

  const rr = selRect();
  const colInSel = (c: number): boolean => state.selKind === "all" ||
    (state.selKind === "cols" ? c >= rr.c0 && c <= rr.c1 : state.selKind === "cells" && c >= rr.c0 && c <= rr.c1);
  const rowInSel = (r: number): boolean => state.selKind === "all" ||
    (state.selKind === "rows" ? r >= rr.r0 && r <= rr.r1 : state.selKind === "cells" && r >= rr.r0 && r <= rr.r1);

  if (HW || HH) {
  ctx.fillStyle = colors.headerBg;
  ctx.fillRect(0, 0, v.w, HH);
  ctx.fillRect(0, 0, HW, v.h);
  if (HW && HH) {
    const pad = 4;
    const size = Math.min(HW, HH) - pad * 2;
    cornerMarkBox = { x: HW - pad - size, y: HH - pad - size, w: size, h: size };
    ctx.save();
    ctx.fillStyle = colors.headerText || "#6b7280";
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.moveTo(cornerMarkBox.x + size, cornerMarkBox.y);
    ctx.lineTo(cornerMarkBox.x + size, cornerMarkBox.y + size);
    ctx.lineTo(cornerMarkBox.x, cornerMarkBox.y + size);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.font = "12px system-ui, sans-serif";
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  const drawColHeaders = (clipX: number, clipW: number, wantFrozen: boolean): void => {
    if (clipW <= 0) return;
    ctx.save(); ctx.beginPath(); ctx.rect(clipX, GH, clipW, HH - GH); ctx.clip();
    for (let i = 0; i < geo.cols; i++) {
      if (geo.colW[i] <= 0) continue;
      if ((geo.colIdx[i] < F.fc) !== wantFrozen) continue;
      const c = geo.colIdx[i];
      if (colInSel(c)) { ctx.fillStyle = colors.sel; ctx.fillRect(geo.colX[i], GH, geo.colW[i], HH - GH); }
      ctx.fillStyle = colInSel(c) ? colors.accent : colors.muted;
      ctx.fillText(colName(c), geo.colX[i] + geo.colW[i] / 2, GH + (HH - GH) / 2);
    }
    ctx.restore();
  };
  if (F.fc) drawColHeaders(HW, F.bodyX0 - HW, true);
  drawColHeaders(F.bodyX0, v.w - F.bodyX0, false);

  const drawRowHeaders = (clipY: number, clipH: number, wantFrozen: boolean): void => {
    if (clipH <= 0) return;
    ctx.save(); ctx.beginPath(); ctx.rect(GW, clipY, HW - GW, clipH); ctx.clip();
    for (let i = 0; i < geo.rows; i++) {
      if (geo.rowH[i] <= 0) continue;
      if ((geo.rowIdx[i] < F.fr) !== wantFrozen) continue;
      const r = geo.rowIdx[i];
      if (rowInSel(r)) { ctx.fillStyle = colors.sel; ctx.fillRect(GW, geo.rowY[i], HW - GW, geo.rowH[i]); }
      ctx.fillStyle = rowInSel(r) ? colors.accent : colors.muted;
      ctx.fillText(String(r + 1), GW + (HW - GW) / 2, geo.rowY[i] + geo.rowH[i] / 2);
    }
    ctx.restore();
  };
  if (F.fr) drawRowHeaders(HH, F.bodyY0 - HH, true);
  drawRowHeaders(F.bodyY0, v.h - F.bodyY0, false);
  drawHiddenMarkers();
  drawOutlineGutter(v);
  }
  drawFreezeDividers(v);
  drawMoveGhost(v);
  drawMoveDropIndicator(v);
  drawFreezeHandles();

  if (editSurface === inline) positionInline();
  else if (imeArmed) placeImeHost();
  placeNoteEditor();
  updateNameBox();
  updateNumberFormatReadout();
  announceCell();
  scheduleA11yGrid();
  updateGridCounts();
  updateCellMode();
  dropStaleStatusMessage();
  updateScrollbars(v);
  updateStats();
  if (wasm) refreshFormulaBar();
  if (wasm && activePanel) refreshPanel();
  if (wasm) emitStateEvents();
  if (wasm) { try { customFunctionsTick(); } catch {} }
}

export const FREEZE_GRAB = 8;

export const FREEZE_HANDLE = 7;

export let navBlock: CellRect | null = null;
let tabOrigin: number | null = null;

function resetNavRuns() {
  navBlock = null;
  tabOrigin = null;
}

export function holdBlock(b: CellRect): void {
  navBlock = { r0: b.r0, c0: b.c0, r1: b.r1, c1: b.c1 };
}

export function releaseBlock() {
  navBlock = null;
}

export function enterStep(back = false): void {
  const b = navTarget();
  if (b) { navBlock = b; stepWithin(b, "row", back); return; }
  const col = tabOrigin !== null ? tabOrigin : state.sel.col;
  tabOrigin = null;
  const to = stepFrom(state.sel.row, state.sel.col, back ? -1 : 1, 0);
  select(to.row, col);
}

function tabStep(back = false): void {
  const b = navTarget();
  if (b) { navBlock = b; stepWithin(b, "col", back); return; }
  if (tabOrigin === null) tabOrigin = state.sel.col;
  const origin = tabOrigin;
  const to = stepFrom(state.sel.row, state.sel.col, 0, back ? -1 : 1);
  select(to.row, to.col);
  tabOrigin = origin;
}

export function select(row: number, col: number): void {
  let r = Math.max(0, row);
  let c = Math.max(0, col);
  const m = mergeAt(r, c);
  if (m) { r = m.r0; c = m.c0; }
  state.sel = { row: r, col: c };
  state.anchor = { row: r, col: c };
  state.selKind = "cells";
  state.ranges = [];
  extending = false;
  lastFill = null;
  hideFillOptions();
  resetNavRuns();
  ensureVisible();
  draw();
}

export function extend(row: number, col: number): void {
  if (navBlock) {
    const b = navBlock;
    navBlock = null;
    tabOrigin = null;
    state.sel = {
      row: state.anchor.row === b.r0 ? b.r1 : b.r0,
      col: state.anchor.col === b.c0 ? b.c1 : b.c0,
    };
  }
  state.anchor = { row: Math.max(0, row), col: Math.max(0, col) };
  state.selKind = "cells";
  extending = true;
  endExtendOnShiftUp();
  ensureVisible(state.anchor.row, state.anchor.col);
  draw();
}

let shiftUpArmed = false;
function endExtendOnShiftUp() {
  if (shiftUpArmed || typeof document === "undefined") return;
  shiftUpArmed = true;
  document.addEventListener("keyup", (e) => {
    if (e.key !== "Shift" || !extending) return;
    extending = false;
    draw();
  }, { capture: true, signal: editorSignal() });
}

let dataBarStyleCache: { padX: number; padY: number; alpha: number; defaultColor: string } | null = null;
function dataBarStyle(): { padX: number; padY: number; alpha: number; defaultColor: string } {
  if (dataBarStyleCache) return dataBarStyleCache;
  try {
    dataBarStyleCache = JSON.parse(wasm.session_data_bar_style());
  } catch {
    dataBarStyleCache = { padX: 1, padY: 2, alpha: 0.45, defaultColor: "638EC6" };
  }
  return dataBarStyleCache!;
}

const TOUCH_HANDLE_R = 7;
const TOUCH_HANDLE_GRAB = 18;

function coarsePrimaryPointer() {
  try { return window.matchMedia("(pointer: coarse)").matches; } catch { return false; }
}

function touchHandlesOn() {
  return touchSeen || coarsePrimaryPointer();
}

function touchHandleAt(px: number, py: number): "tl" | "br" | null {
  if (!touchHandlesOn() || state.selKind !== "cells" || state.fill) return null;
  let best: "tl" | "br" | null = null;
  let bestD = TOUCH_HANDLE_GRAB;
  for (const corner of ["tl", "br"] as const) {
    const h = touchHandles[corner];
    if (!h) continue;
    const d = Math.hypot(px - h.x, py - h.y);
    if (d <= bestD) { best = corner; bestD = d; }
  }
  return best;
}

function startHandleDrag(px: number, py: number): boolean {
  const corner = touchHandleAt(px, py);
  if (!corner) return false;
  const r = selRect();
  resetNavRuns();
  endInline();
  hideFillOptions();
  const fixed = corner === "tl" ? { row: r.r1, col: r.c1 } : { row: r.r0, col: r.c0 };
  const moving = corner === "tl" ? { row: r.r0, col: r.c0 } : { row: r.r1, col: r.c1 };
  state.sel = fixed;
  state.anchor = moving;
  state.selKind = "cells";
  state.ranges = [];
  handleDrag = { corner };
  state.dragging = true;
  dragPos = { px, py };
  return true;
}

function moveHandleDrag(px: number, py: number): void {
  const rect = canvas.getBoundingClientRect();
  const z = state.zoom || 1;
  const f = state.freeze || { bodyX0: HW, bodyY0: HH };
  dragPos = { px, py };
  const cx = Math.min(Math.max(px, f.bodyX0 + 1), rect.width / z - 2);
  const cy = Math.min(Math.max(py, f.bodyY0 + 1), rect.height / z - 2);
  const hit = cellAt(cx, cy);
  if (hit && (hit.row !== state.anchor.row || hit.col !== state.anchor.col)) {
    state.anchor = { row: hit.row, col: hit.col };
    draw();
  }
  maybeAutoScroll();
}

function endHandleDrag() {
  if (!handleDrag) return;
  handleDrag = null;
  state.dragging = false;
  dragPos = null;
  stopAutoScroll();
  extending = false;
  draw();
}

export const AUTOSCROLL_EDGE = 28;

function edgeScrollingDrag() {
  return state.dragging || !!state.fill || !!formulaRefDrag;
}

function updateRefDrag(px: number, py: number): void {
  if (!formulaRefDrag) return;
  const hit = cellAt(px, py);
  if (!hit) return;
  const a = formulaRefDrag.anchor;
  const r0 = Math.min(a.row, hit.row), r1 = Math.max(a.row, hit.row);
  const c0 = Math.min(a.col, hit.col), c1 = Math.max(a.col, hit.col);
  const ref = (r0 === r1 && c0 === c1) ? A1(r0, c0) : `${A1(r0, c0)}:${A1(r1, c1)}`;
  insertRef(ref);
}

function autoScrollTick() {
  autoRaf = 0;
  if (!edgeScrollingDrag() || !dragPos) return;
  const { sx, sy, cx, cy } = edgeVelocity();
  if (sx === 0 && sy === 0) return;
  const SPEED = 0.5;
  const x0 = state.scrollX, y0 = state.scrollY;
  state.scrollX = Math.max(0, state.scrollX + sx * SPEED);
  state.scrollY = Math.max(0, state.scrollY + sy * SPEED);
  if (state.scrollX === x0 && state.scrollY === y0) return;
  if (state.headerDrag === "col") selectColumn(colAtX(cx), true);
  else if (state.headerDrag === "row") selectRow(rowAtY(cy), true);
  else if (state.fill) { const t = dragTargetXY(); updateFill(t.cx, t.cy); }
  else if (formulaRefDrag) { const t = dragTargetXY(); updateRefDrag(t.cx, t.cy); }
  else if (handleDrag) {
    const hit = cellAt(cx, cy);
    if (hit) { state.anchor = { row: hit.row, col: hit.col }; state.selKind = "cells"; }
  } else {
    const hit = cellAt(cx, cy);
    if (hit) { state.sel = { row: hit.row, col: hit.col }; state.selKind = "cells"; }
  }
  draw();
  autoRaf = requestAnimationFrame(autoScrollTick);
}
function maybeAutoScroll() {
  const { sx, sy } = edgeVelocity();
  if (edgeScrollingDrag() && dragPos && (sx !== 0 || sy !== 0)) {
    if (!autoRaf) autoRaf = requestAnimationFrame(autoScrollTick);
  } else {
    stopAutoScroll();
  }
}
function stopAutoScroll() { if (autoRaf) { cancelAnimationFrame(autoRaf); autoRaf = 0; } }

export let hiddenColMarks: HiddenColMark[] = [];
export let hiddenRowMarks: HiddenRowMark[] = [];
function drawHiddenMarkers(): void {
  hiddenColMarks = [];
  hiddenRowMarks = [];
  let colRun: HiddenColMark | null = null;
  for (let i = 0; i < geo.colIdx.length; i++) {
    if (geo.colW[i] <= 0) {
      if (!colRun) colRun = { x: geo.colX[i], from: geo.colIdx[i], to: geo.colIdx[i] };
      else colRun.to = geo.colIdx[i];
    } else if (colRun) { hiddenColMarks.push(colRun); colRun = null; }
  }
  if (colRun) hiddenColMarks.push(colRun);
  let rowRun: HiddenRowMark | null = null;
  for (let i = 0; i < geo.rowIdx.length; i++) {
    if (geo.rowH[i] <= 0) {
      if (!rowRun) rowRun = { y: geo.rowY[i], from: geo.rowIdx[i], to: geo.rowIdx[i] };
      else rowRun.to = geo.rowIdx[i];
    } else if (rowRun) { hiddenRowMarks.push(rowRun); rowRun = null; }
  }
  if (rowRun) hiddenRowMarks.push(rowRun);

  ctx.save();
  ctx.fillStyle = colors.accent;
  for (const m of hiddenColMarks) {
    if (m.x < HW) continue;
    const h = Math.min(14, HH - 6);
    const top = (HH - h) / 2;
    ctx.fillRect(m.x - 4, top, 8, h);
    ctx.fillStyle = "#fff";
    const cy = top + h / 2;
    ctx.beginPath();
    ctx.moveTo(m.x - 1.2, cy - 3); ctx.lineTo(m.x - 3.2, cy); ctx.lineTo(m.x - 1.2, cy + 3);
    ctx.closePath();
    ctx.moveTo(m.x + 1.2, cy - 3); ctx.lineTo(m.x + 3.2, cy); ctx.lineTo(m.x + 1.2, cy + 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = colors.accent;
  }
  for (const m of hiddenRowMarks) {
    if (m.y < HH) continue;
    const w = Math.min(18, HW - 6);
    const left = (HW - w) / 2;
    ctx.fillRect(left, m.y - 4, w, 8);
    ctx.fillStyle = "#fff";
    const cx = left + w / 2;
    ctx.beginPath();
    ctx.moveTo(cx - 3, m.y - 1.2); ctx.lineTo(cx, m.y - 3.2); ctx.lineTo(cx + 3, m.y - 1.2);
    ctx.closePath();
    ctx.moveTo(cx - 3, m.y + 1.2); ctx.lineTo(cx, m.y + 3.2); ctx.lineTo(cx + 3, m.y + 1.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = colors.accent;
  }
  ctx.restore();
}

function drawOutlineGutter(v: { w: number; h: number }): void {
  outlineToggles = [];
  if (!wasm || (!GW && !GH)) return;
  ctx.save();
  ctx.font = "10px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const toggle = (bx: number, by: number, size: number, collapsed: boolean): void => {
    ctx.fillStyle = colors.bg;
    ctx.fillRect(bx, by, size, size);
    ctx.strokeStyle = colors.muted;
    ctx.lineWidth = 1;
    ctx.strokeRect(bx + 0.5, by + 0.5, size - 1, size - 1);
    ctx.strokeStyle = colors.fg;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(bx + 2.5, by + size / 2);
    ctx.lineTo(bx + size - 2.5, by + size / 2);
    if (collapsed) {
      ctx.moveTo(bx + size / 2, by + 2.5);
      ctx.lineTo(bx + size / 2, by + size - 2.5);
    }
    ctx.stroke();
  };

  if (GW) {
    const info = readOutline(state.firstRow, geo.rows, false);
    ctx.beginPath();
    ctx.rect(0, HH, GW, v.h - HH);
    ctx.clip();
    for (let i = 0; i < geo.rows; i++) {
      if (geo.rowH[i] <= 0) continue;
      const r = geo.rowIdx[i];
      const line = info[r];
      if (!line) continue;
      const depth = Math.max(0, line.l - (line.b ? 1 : 0));
      const cx = 4 + depth * OUTLINE_STEP;
      if (line.l > 0) {
        ctx.fillStyle = colors.muted;
        ctx.globalAlpha = 0.45;
        ctx.fillRect(4 + (line.l - 1) * OUTLINE_STEP + 4, geo.rowY[i], 1, geo.rowH[i]);
        ctx.globalAlpha = 1;
      }
      if (!line.b) continue;
      const size = 9;
      const by = geo.rowY[i] + (geo.rowH[i] - size) / 2;
      toggle(cx, by, size, !!line.c);
      outlineToggles.push({ x: cx, y: by, w: size, h: size, index: r, columns: false });
    }
  }
  ctx.restore();

  if (GH) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(HW, 0, v.w - HW, GH);
    ctx.clip();
    const info = readOutline(state.firstCol, geo.cols, true);
    for (let i = 0; i < geo.cols; i++) {
      if (geo.colW[i] <= 0) continue;
      const c = geo.colIdx[i];
      const line = info[c];
      if (!line) continue;
      const depth = Math.max(0, line.l - (line.b ? 1 : 0));
      const cy = 4 + depth * OUTLINE_STEP;
      if (line.l > 0) {
        ctx.fillStyle = colors.muted;
        ctx.globalAlpha = 0.45;
        ctx.fillRect(geo.colX[i], 4 + (line.l - 1) * OUTLINE_STEP + 4, geo.colW[i], 1);
        ctx.globalAlpha = 1;
      }
      if (!line.b) continue;
      const size = 9;
      const bx = geo.colX[i] + (geo.colW[i] - size) / 2;
      toggle(bx, cy, size, !!line.c);
      outlineToggles.push({ x: bx, y: cy, w: size, h: size, index: c, columns: true });
    }
    ctx.restore();
  }
}

export const COLOR_PALETTE = [
  "000000", "434343", "666666", "999999", "b7b7b7", "cccccc", "d9d9d9", "efefef", "f3f3f3", "ffffff",
  "980000", "ff0000", "ff9900", "ffff00", "00ff00", "00ffff", "4a86e8", "0000ff", "9900ff", "ff00ff",
  "e6b8af", "f4cccc", "fce5cd", "fff2cc", "d9ead3", "d0e0e3", "c9daf8", "cfe2f3", "d9d2e9", "ead1dc",
  "dd7e6b", "ea9999", "f9cb9c", "ffe599", "b6d7a8", "a2c4c9", "a4c2f4", "9fc5e8", "b4a7d6", "d5a6bd",
  "cc4125", "e06666", "f6b26b", "ffd966", "93c47d", "76a5af", "6d9eeb", "6fa8dc", "8e7cc3", "c27ba0",
];
export let recentColors: string[] = [];
export function pushRecent(hex: string): void {
  const h = (hex || "").toUpperCase();
  if (!h) return;
  recentColors = [h, ...recentColors.filter((c) => c !== h)].slice(0, 10);
}

let volatileSeed = 1;

export function hostNow() { return new Date(); }

export function syncClock(reseed = false) {
  if (!wasm) return;
  if (reseed) volatileSeed = (volatileSeed * 1103515245 + 12345) >>> 0;
  const { serial, seed } = clockReading();
  try { wasm.session_set_clock(serial, seed); } catch {}
}

export function clockReading() {
  const now = hostNow();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return { serial: local.getTime() / 86400000 + 25569, seed: volatileSeed };
}

export let painter: PainterState | null = null;
export function setPainter(next: PainterState | null): void {
  painter = next;
  setSheetsUi((s) => ({ fmt: { ...s.fmt, painterActive: Boolean(next) } }));
  if (canvas) canvas.style.cursor = next ? "copy" : "cell";
}

export let filterInfo: FilterInfo | null = null;
let filterRegions: FilterRegionInfo[] = [];
export let filterHidden = 0;
export let filterButtons: FilterButton[] = [];

function filterArrowReserve(row: number, col: number, cellW: number): number {
  if (!(cellW >= 18)) return 0;
  for (const region of filterRegions) {
    if (row === region.r0 && col >= region.c0 && col <= region.c1) return FILTER_ARROW_W;
  }
  return 0;
}

function refreshFilterInfo() {
  filterInfo = null;
  filterRegions = [];
  filterHidden = 0;
  if (!wasm) return;
  try {
    const j = wasm.session_filter_info(state.sheet);
    if (j && j !== "null") {
      const parsed = JSON.parse(j) as Omit<FilterInfo, "cols"> & { cols: number[] };
      filterInfo = { ...parsed, cols: new Set(parsed.cols) };
    }
  } catch {}
  try {
    const payload = JSON.parse(wasm.session_filter_regions(state.sheet)) as { hidden?: number; regions: (Omit<FilterRegionInfo, "cols"> & { cols: number[] })[] };
    filterHidden = payload.hidden || 0;
    filterRegions = payload.regions.map((r) => ({ ...r, cols: new Set(r.cols) }));
  } catch {}
}

function drawFilterButtons(withQuad: (row: number, col: number, fn: () => void) => void): void {
  filterButtons = [];
  for (const region of filterRegions) drawFilterRegion(withQuad, region);
}

export let activePanel: string | null = null;
export let panelRangeEls: { textContent: string | null }[] = [];
export let panelNote: PanelNoteState | null = null;
const noteDrafts = new Map();

export const A1range = (s: CellRect): string =>
  (s.r0 === s.r1 && s.c0 === s.c1) ? A1(s.r0, s.c0) : `${A1(s.r0, s.c0)}:${A1(s.r1, s.c1)}`;

export let panelChart: PanelChartState | null = null;

const CHART_KINDS = [
  ["column", "Column"], ["bar", "Bar"], ["line", "Line"],
  ["area", "Area"], ["pie", "Pie"], ["doughnut", "Doughnut"], ["scatter", "Scatter"],
];

const LEGEND_POSITIONS = [
  ["", "None"], ["r", "Right"], ["b", "Bottom"], ["t", "Top"], ["l", "Left"],
];

export function buildChartPanel(_body: HTMLElement): void {
  setSheetsUi((s) => ({ panelTick: s.panelTick + 1 }));
}

function chartMouseDown(px: number, py: number): boolean {
  const sel = chartSel;
  if (sel && sel.sheet === state.sheet) {
    const frame = chartFrames.find((f) => f.index === sel.index);
    if (frame) {
      const points = chartHandlePoints(frame);
      for (let i = 0; i < points.length; i++) {
        const [hx, hy] = points[i];
        if (Math.abs(px - hx) <= CHART_HANDLE + 3 && Math.abs(py - hy) <= CHART_HANDLE + 3) {
          chartDrag = { index: sel.index, handle: i, x0: px, y0: py, px, py };
          return true;
        }
      }
    }
  }
  for (let i = chartFrames.length - 1; i >= 0; i--) {
    const f = chartFrames[i];
    if (px >= f.x && px <= f.x + f.w && py >= f.y && py <= f.y + f.h) {
      const idx = f.index ?? i;
      chartSel = { sheet: state.sheet, index: idx };
      panelChart = { ...chartSel };
      chartDrag = { index: idx, handle: null, x0: px, y0: py, px, py };
      if (activePanel === "chart") refreshChartPanel();
      draw();
      return true;
    }
  }
  if (chartSel) { chartSel = null; draw(); }
  return false;
}

function chartMouseUp() {
  if (!chartDrag) return;
  const rect = chartDragRect();
  const moved = Math.abs(chartDrag.px - chartDrag.x0) > 2
    || Math.abs(chartDrag.py - chartDrag.y0) > 2;
  const index = chartDrag.index;
  chartDrag = null;
  if (!rect || !moved) { draw(); return; }
  const from = anchorPoint(rect.x, rect.y);
  const to = anchorPoint(rect.x + rect.w, rect.y + rect.h);
  let r1 = Math.max(from.row, to.row - 1);
  let c1 = Math.max(from.col, to.col - 1);
  let def;
  try {
    def = JSON.parse(wasm.session_chart_defs(state.sheet))[index];
  } catch { return; }
  if (!def) return;
  def.anchor = [from.row, from.col, r1, c1];
  def.fromOffset = [pxToEmu(from.dx), pxToEmu(from.dy)];
  const degenerate = to.row - 1 < from.row || to.col - 1 < from.col;
  def.toOffset = degenerate ? [0, 0] : [pxToEmu(to.dx), pxToEmu(to.dy)];
  panelChart = { sheet: state.sheet, index };
  applyChart(def);
}

function chartDialog(kind: string): void {
  const r = effectiveRange();
  let bounds = r;
  if (r.r0 === r.r1 && r.c0 === r.c1) {
    try {
      const blk = JSON.parse(wasm.session_block_bounds(state.sheet, r.r0, r.c0));
      if (blk) bounds = { r0: blk.r0, c0: blk.c0, r1: blk.r1, c1: blk.c1 };
    } catch { }
  }
  try {
    const index = wasm.session_create_chart(
      state.sheet, bounds.r0, bounds.c0, bounds.r1, bounds.c1, kind);
    panelChart = { sheet: state.sheet, index };
  } catch (e) { statusError(errText(e)); return; }
  invalidateGrowth();
  draw();
  openPanel("chart");
  status.textContent = "chart added — drag it to move, or use Move here";
}

export let panelPivot: PanelPivotState | null = null;

export const PIVOT_AREAS: [PivotAreaKey, string][] = [
  ["filters", "Filters"],
  ["cols", "Columns"],
  ["rows", "Rows"],
  ["values", "Values"],
];

export const PIVOT_AGGREGATES = [
  ["sum", "Sum"], ["count", "Count"], ["countNums", "Count numbers"],
  ["average", "Average"], ["max", "Max"], ["min", "Min"],
  ["product", "Product"], ["stdDev", "StdDev"], ["stdDevp", "StdDevp"],
  ["var", "Var"], ["varp", "Varp"],
];

export const PIVOT_SORTS = [
  ["ascending", "↑", "A→Z / smallest first"],
  ["descending", "↓", "Z→A / largest first"],
  ["dataSource", "⇅", "source order"],
];

export function buildPivotPanel(_body: HTMLElement): void {
  setSheetsUi((s) => ({ panelTick: s.panelTick + 1 }));
}

async function pivotDialog() {
  const here = pivotAt(state.sel.row, state.sel.col);
  if (here) { panelPivot = { sheet: state.sheet, index: here.index }; openPanel("pivot"); return; }

  const r = effectiveRange();
  let bounds = r;
  if (r.r0 === r.r1 && r.c0 === r.c1) {
    try {
      const blk = JSON.parse(wasm.session_block_bounds(state.sheet, r.r0, r.c0));
      if (blk) bounds = { r0: blk.r0, c0: blk.c0, r1: blk.r1, c1: blk.c1 };
    } catch { }
  }
  if (bounds.r1 <= bounds.r0) {
    statusError("select a table with a header row and at least one row of data");
    return;
  }
  const source = state.sheet;
  let dest;
  try {
    dest = wasm.session_add_sheet();
    const index = wasm.session_create_pivot(
      source, bounds.r0, bounds.c0, bounds.r1, bounds.c1, dest, 0, 0, "");
    panelPivot = { sheet: dest, index };
  } catch (e) { statusError(errText(e)); return; }
  renderTabs();
  switchSheet(dest);
  invalidateGrowth();
  draw();
  openPanel("pivot");
  status.textContent = "drag a field into Values to see the report";
}

export let locale = "en-US";
export const messages = new Map();

export const menuMnemonics = new Map();

export const listeners = new Map();

export const lastReported = { selection: "", dirty: null, calc: "", undo: "" };

const READ_ONLY_SAFE = [
  /^edit\.copy$/, /^edit\.select-all$/,
  /^view\.zoom/,
  /^view\.show\.formula-bar$/,
  /^tools\.calculation/,
  /^file\.download/, /^file\.print$/,
  /^help\./,
  /^view\.macros$/, /^developer\.macros$/,
  /^file\.trust-center$/,
];

export const isReadOnlySafe = (id: string): boolean => READ_ONLY_SAFE.some((re) => re.test(id));

export let openBudgetMs = 10_000;
export let recalcBudgetMs = 5_000;

export function openPanel(tool: string): void {
  const id: SheetsPanelId =
    tool === "dv" || tool === "cf" || tool === "table" || tool === "pivot" || tool === "chart"
    || tool === "page" || tool === "stats" || tool === "history"
      ? tool
      : "comments";
  activePanel = tool;
  panelRangeEls = [];
  panelNote = null;
  const panelTitle =
    id === "dv" ? "Data validation"
      : id === "cf" ? "Conditional formatting"
      : id === "table" ? "Table"
      : id === "pivot" ? "PivotTable fields"
      : id === "chart" ? "Chart"
      : id === "page" ? "Page setup"
      : id === "stats" ? "Column stats"
      : id === "history" ? "Version history"
      : "Comments";
  const panelScope = maybeCurrentScope();
  if (panelScope) chromeSlice.set(panelScope, { sidePanelOpen: true, sidePanelTitle: panelTitle });
  setSheetsUi((s) => ({ activePanel: id, panelTick: s.panelTick + 1 }));
  requestAnimationFrame(() => resize());
}

export function cellAuthor(row: number, col: number): string {
  try { return wasm.session_cell_author(state.sheet, row, col) || ""; }
  catch { return ""; }
}

export function fmtBytes(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let i = 0;
  while (n >= 1024 && i < units.length - 1) { n /= 1024; i += 1; }
  return `${n < 10 && i > 0 ? n.toFixed(1) : Math.round(n)} ${units[i]}`;
}

export function convertTextToNumbers(): void {
  const r = effectiveRange();
  let changed = 0;
  try { changed = wasm.session_convert_text_to_numbers(state.sheet, r.r0, r.c0, r.r1, r.c1); }
  catch (why) { statusError(errText(why)); return; }
  if (!changed) {
    status.textContent = "nothing in the selection is a number stored as text";
    return;
  }
  recalculateNow();
  draw();
  status.textContent = `converted ${changed} cell${changed === 1 ? "" : "s"} to numbers`;
}

export function closePanel(): void {
  if (!activePanel) return;
  const panelScope = maybeCurrentScope();
  if (panelScope) chromeSlice.set(panelScope, { sidePanelOpen: false });
  activePanel = null;
  panelRangeEls = [];
  panelNote = null;
  setSheetsUi({ activePanel: null });
  requestAnimationFrame(() => resize());
  canvas?.focus();
}

function refreshPanel(): void {
  if (!activePanel) return;
  if (activePanel === "pivot") {
    const here = pivotAt(state.sel.row, state.sel.col);
    if (here && (!panelPivot || panelPivot.sheet !== state.sheet || panelPivot.index !== here.index)) {
      panelPivot = { sheet: state.sheet, index: here.index };
    }
  }
  setSheetsUi((s) => ({ panelTick: s.panelTick + 1 }));
}

export function isThreadedComment(t: CommentThread | null | undefined): boolean {
  return !!t && (!!t.created || !!t.resolved || (Array.isArray(t.replies) && t.replies.length > 0));
}

export function openCommentsPane(): void {
  if (activePanel !== "note") togglePanel("note");
  else panelNote?.refresh?.();
}

let noteEditor: NoteEditorState | null = null;

export function editNote() {
  if (!wasm) return;
  const { row, col } = state.sel;
  const t = readThread(row, col);
  if (isThreadedComment(t)) { openCommentsPane(); return; }
  if (readOnly()) { statusError("this workbook is open for reading only"); return; }
  openNoteEditor(row, col, t);
}

export function deleteNote() {
  const { row, col } = state.sel;
  if (noteEditor) closeNoteEditor(false);
  try { wasm.session_set_comment(state.sheet, row, col, "", "", ""); }
  catch (e) { statusError(errText(e)); return; }
  draw();
}

function openNoteEditor(row: number, col: number, t: CommentThread | null): void {
  closeNoteEditor(true);
  const author = t ? (t.author || "") : commentAuthor();
  const original = t?.text ?? "";
  const x = colXAt(col);
  const y = rowYAt(row);
  const z = state.zoom || 1;
  noteEditor = {
    el: null as unknown as HTMLElement,
    ta: { value: original } as unknown as HTMLTextAreaElement,
    sheet: state.sheet,
    row,
    col,
    author,
    original,
  };
  setSheetsUi({
    commentTip: null,
    noteEditor: {
      sheet: state.sheet,
      row,
      col,
      author,
      text: original,
      original,
      x: x !== undefined ? (x + colWAt(col)) * z + NOTE_GAP : 0,
      y: y !== undefined ? y * z : 0,
      hidden: x === undefined || y === undefined,
    },
  });
}

export function updateNoteEditorText(text: string): void {
  if (noteEditor) noteEditor.ta.value = text;
  setSheetsUi((s) => (s.noteEditor ? { noteEditor: { ...s.noteEditor, text } } : {}));
}

export function placeNoteEditor(): void {
  const n = noteEditor;
  if (!n) return;
  const x = colXAt(n.col), y = rowYAt(n.row);
  const hidden = n.sheet !== state.sheet || x === undefined || y === undefined;
  const z = state.zoom || 1;
  setSheetsUi((s) => (s.noteEditor ? {
    noteEditor: {
      ...s.noteEditor,
      hidden,
      x: hidden ? s.noteEditor.x : ((x ?? 0) + colWAt(n.col)) * z + NOTE_GAP,
      y: hidden ? s.noteEditor.y : (y ?? 0) * z,
    },
  } : {}));
}

const NOTE_GAP = 12;

export function closeNoteEditor(save = true): void {
  const n = noteEditor;
  if (!n) return;
  noteEditor = null;
  const uiNote = getSheetsUi()?.noteEditor;
  const text = (uiNote ? uiNote.text : n.ta.value).trim();
  setSheetsUi({ noteEditor: null });
  if (!save) return;
  if (text === n.original.trim()) return;
  try { wasm.session_set_comment(n.sheet, n.row, n.col, text, n.author, ""); }
  catch (e) { statusError(errText(e)); return; }
  draw();
}

function showNoteTip(row: number, col: number, t: CommentThread): void {
  const z = state.zoom || 1;
  setSheetsUi({
    commentTip: {
      x: ((colXAt(col) ?? 0) + colWAt(col)) * z + NOTE_GAP,
      y: (rowYAt(row) ?? 0) * z,
      author: t.author || "",
      text: t.text ?? "",
      isNote: true,
    },
  });
}

export const TOTALS_FUNCTIONS = [
  ["None", ""],
  ["Sum", "sum"],
  ["Average", "average"],
  ["Count", "count"],
  ["Count numbers", "countNums"],
  ["Max", "max"],
  ["Min", "min"],
  ["Std dev", "stdDev"],
  ["Var", "var"],
];

export const TABLE_STYLES = [
  ["None", ""],
  ["Light blue", "TableStyleLight2"],
  ["Light green", "TableStyleLight7"],
  ["Blue", "TableStyleMedium2"],
  ["Orange", "TableStyleMedium3"],
  ["Grey", "TableStyleMedium4"],
  ["Gold", "TableStyleMedium5"],
  ["Steel", "TableStyleMedium6"],
  ["Green", "TableStyleMedium7"],
  ["Dark blue", "TableStyleDark2"],
];

export const SIZE_LADDER = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 36, 48, 72];

export let borderStyle = "thin";
export let borderColor = "";
export function setBorderStyleValue(v: string): void { borderStyle = v; }
export function setBorderColorValue(v: string): void { borderColor = v; }

export let tipEl: HTMLElement | null = null;
export let tipTimer: ReturnType<typeof setTimeout> | number = 0;

export const BD_TITLES: Record<string, string> = {
  all: "All borders", inner: "Inner borders", outer: "Outer border",
  horizontal: "Inside horizontal", vertical: "Inside vertical", none: "Clear borders",
  top: "Top border", bottom: "Bottom border", left: "Left border", right: "Right border",
  topandbottom: "Top and bottom border", bottomdouble: "Bottom double border",
  bottomthick: "Thick bottom border",
  diagdown: "Diagonal down", diagup: "Diagonal up", diagboth: "Both diagonals",
  nodiag: "Clear diagonals",
};
export const findState: { matches: FindMatch[]; idx: number; open: boolean } = { matches: [], idx: -1, open: false };

export let lastClipTsv: string | null = null;

let clipMarch: ClipMarchState | null = null;
let marchOffset = 0;
let marchRaf = 0;
let marchLast = 0;
function marchTick(t: number): void {
  if (!clipMarch) { marchRaf = 0; return; }
  if (prefersReducedMotion()) { marchRaf = 0; return; }
  if (t - marchLast > 80) { marchOffset = (marchOffset + 1) % 8; marchLast = t; draw(); }
  marchRaf = requestAnimationFrame(marchTick);
}
function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
    : false;
}

function startMarch(s: CellRect, cut: boolean): void {
  clipMarch = { sheet: state.sheet, r0: s.r0, c0: s.c0, r1: s.r1, c1: s.c1, cut };
  if (!marchRaf) marchRaf = requestAnimationFrame(marchTick);
  draw();
}
export function stopMarch() {
  if (!clipMarch) return;
  try { wasm.session_clip_clear(); } catch {}
  clipMarch = null;
  if (marchRaf) { cancelAnimationFrame(marchRaf); marchRaf = 0; }
  draw();
}

export async function clipToOS(s: CellRect, cut: boolean, grid: SelectionGrid | null = null): Promise<boolean> {
  const rows = grid ? Uint32Array.from(grid.rows) : null;
  const cols = grid ? Uint32Array.from(grid.cols) : null;
  if (rows && cols) wasm.session_clip_copy_grid(state.sheet, rows, cols);
  else wasm.session_clip_copy(state.sheet, s.r0, s.c0, s.r1, s.c1, cut);
  startMarch(s, cut);
  const copyHtml = () => (rows && cols
    ? wasm.session_copy_html_grid(state.sheet, rows, cols)
    : wasm.session_copy_html(state.sheet, s.r0, s.c0, s.r1, s.c1));
  const tsv = rows && cols
    ? wasm.session_copy_tsv_grid(state.sheet, rows, cols)
    : wasm.session_copy_tsv(state.sheet, s.r0, s.c0, s.r1, s.c1);
  lastClipTsv = tsv;
  try {
    const html = copyHtml();
    if (navigator.clipboard.write && typeof ClipboardItem !== "undefined") {
      const item = new ClipboardItem({
        "text/html": new Blob([html], { type: "text/html" }),
        "text/plain": new Blob([tsv], { type: "text/plain" }),
      });
      await navigator.clipboard.write([item]);
      return true;
    }
  } catch { }
  try { await navigator.clipboard.writeText(tsv); return true; }
  catch { return false; }
}
export function cellsFromClipboardHtml(html: string) {
  let doc: Document;
  try {
    doc = new DOMParser().parseFromString(html, "text/html");
  } catch {
    return null;
  }
  const table = doc.querySelector("table");
  if (!table) return null;

  const hex = (value: string | null | undefined): string | null => {
    if (!value) return null;
    const text = String(value).trim().toLowerCase();
    let m = /^#?([0-9a-f]{6})$/.exec(text);
    if (m) return m[1].toUpperCase();
    m = /^#?([0-9a-f]{3})$/.exec(text);
    if (m) return m[1].split("").map((c) => c + c).join("").toUpperCase();
    m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(text);
    if (m) {
      return [1, 2, 3]
        .map((i) => Math.min(255, Number(m[i])).toString(16).padStart(2, "0"))
        .join("")
        .toUpperCase();
    }
    return null;
  };

  const declarations = (el: Element): Record<string, string> => {
    const out: Record<string, string> = {};
    for (const part of (el.getAttribute("style") ?? "").split(";")) {
      const at = part.indexOf(":");
      if (at < 0) continue;
      out[part.slice(0, at).trim().toLowerCase()] = part.slice(at + 1).trim();
    }
    return out;
  };

  const edgeFrom = (value: string | null | undefined): { style: string; color: string | null } | null => {
    const text = String(value ?? "").trim().toLowerCase();
    if (!text) return null;
    const kind = /\b(none|hidden|solid|double|dashed|dotted|groove|ridge|inset|outset)\b/.exec(text);
    const line = kind ? kind[1] : "solid";
    if (line === "none" || line === "hidden") return null;
    let px = 1;
    const w = /(\d+(?:\.\d+)?)\s*(px|pt)?/.exec(text);
    if (w) px = w[2] === "pt" ? Number(w[1]) * (4 / 3) : Number(w[1]);
    if (/\bthin\b/.test(text)) px = 1;
    if (/\bmedium\b/.test(text)) px = 2;
    if (/\bthick\b/.test(text)) px = 3;
    if (!(px > 0)) return null;
    const style =
      line === "double" ? "double"
      : line === "dashed" ? "dashed"
      : line === "dotted" ? "dotted"
      : px < 1.5 ? "thin"
      : px < 2.5 ? "medium"
      : "thick";
    const colour = /#[0-9a-f]{3}(?:[0-9a-f]{3})?\b/.exec(text) ?? /rgba?\([^)]*\)/.exec(text);
    return { style, color: colour ? hex(colour[0]) : null };
  };

  const cells: Record<string, unknown>[] = [];
  const rows = [...table.querySelectorAll("tr")];
  const taken = new Map<string, boolean>();
  rows.forEach((tr, r) => {
    let c = 0;
    for (const td of tr.children) {
      if (!/^(td|th)$/i.test(td.tagName)) continue;
      while (taken.get(`${r},${c}`)) c += 1;
      const style = { ...declarations(td.closest("tr") ?? td), ...declarations(td) };
      const inner = td.querySelector("font, span, b, i, u, s, strike");
      const innerStyle = inner ? declarations(inner) : {};
      const merged = { ...style, ...innerStyle };
      const weight = merged["font-weight"] ?? "";
      const decoration = `${merged["text-decoration"] ?? ""} ${merged["text-decoration-line"] ?? ""}`;
      const align = (merged["text-align"] ?? td.getAttribute("align") ?? "").toLowerCase();
      const valign = (merged["vertical-align"] ?? td.getAttribute("valign") ?? "").toLowerCase();
      const wrap = (merged["white-space"] ?? "").toLowerCase();
      const size = /^(\d+(?:\.\d+)?)pt/.exec(merged["font-size"] ?? "");
      const rs = Math.max(1, Number(td.getAttribute("rowspan") ?? 1) || 1);
      const cs = Math.max(1, Number(td.getAttribute("colspan") ?? 1) || 1);

      const borders: Record<string, { style: string; color: string | null }> = {};
      for (const side of ["top", "right", "bottom", "left"]) {
        const own = `border-${side}`;
        const edge =
          merged[own] !== undefined ? edgeFrom(merged[own])
          : merged.border !== undefined ? edgeFrom(merged.border)
          : null;
        if (edge) borders[side] = edge;
      }

      cells.push({
        dr: r,
        dc: c,
        rs,
        cs,
        text: (td.textContent ?? "").replace(/ /g, " ").trim(),
        bold:
          !!td.querySelector("b, strong") ||
          weight === "bold" ||
          (Number(weight) >= 600),
        italic: !!td.querySelector("i, em") || (merged["font-style"] ?? "").includes("italic"),
        underline: !!td.querySelector("u") || decoration.includes("underline"),
        strike: !!td.querySelector("s, strike, del") || decoration.includes("line-through"),
        wrap: wrap === "normal" || wrap === "pre-wrap",
        color: hex(merged.color),
        fill: hex(merged["background-color"] ?? merged.background ?? td.getAttribute("bgcolor")),
        font: (merged["font-family"] ?? "").split(",")[0].replace(/["']/g, "").trim() || null,
        sizeHp: size ? Math.round(Number(size[1]) * 2) : null,
        align: ["left", "center", "right", "justify"].includes(align) ? align : null,
        valign: ["top", "middle", "bottom"].includes(valign) ? valign : null,
        numberFormat:
          merged["mso-number-format"]?.replace(/\\/g, "").replace(/^"|"$/g, "") ??
          td.getAttribute("sdnum")?.split(";").pop() ??
          null,
        borders: Object.keys(borders).length ? borders : null,
      });

      for (let dr = 0; dr < rs; dr += 1) {
        for (let dc = 0; dc < cs; dc += 1) taken.set(`${r + dr},${c + dc}`, true);
      }
      c += cs;
    }
  });
  return cells.length ? cells : null;
}

export let editSurface: HTMLTextAreaElement | null = null;

let imeArmed = false;
let lastPointerTouch = false;
let gridKeyEvent: KeyboardEvent | null = null;

export const imeOwnsKey = (e: KeyboardEvent): boolean => e.isComposing || e.keyCode === 229;

function armImeHost() {
  if (!wasm || state.editing || editSurface || !inline || lastPointerTouch) return;
  if (typeof matchMedia === "function" && matchMedia("(hover: none) and (pointer: coarse)").matches) return;
  if (!imeArmed) {
    imeArmed = true;
    inline.value = "";
    inline.classList.add("misty-sheets-ime-host");
    inline.style.display = "block";
    inline.setAttribute("aria-label", canvas.getAttribute("aria-label") || "Spreadsheet grid");
    inline.setAttribute("aria-describedby", "grid-live");
    canvas.classList.add("misty-sheets-keys");
  }
  placeImeHost();
  inline.focus({ preventScroll: true });
}

function disarmImeHost() {
  if (!imeArmed) return;
  imeArmed = false;
  inline.classList.remove("misty-sheets-ime-host");
  inline.removeAttribute("aria-label");
  inline.removeAttribute("aria-describedby");
  canvas.classList.remove("misty-sheets-keys");
  if (editSurface !== inline) inline.style.display = "none";
}

export let editOriginal = "";
export let editMode = "Enter";
export let editHome: EditHomeState | null = null;

export function activeCellLocked() {
  if (!sheetProtectedNow()) return false;
  try {
    return !!JSON.parse(
      wasm.session_cell_protection(state.sheet, state.sel.row, state.sel.col)).locked;
  } catch {
    return true;
  }
}

const visibleBottomPx = () => {
  const vv = window.visualViewport;
  if (!vv) return window.innerHeight;
  return Math.min(window.innerHeight, vv.offsetTop + vv.height);
};

const EDIT_CLEARANCE = 8;

function keepEditVisible() {
  if (!wasm || !state.editing || editSurface !== inline) return;
  const box = inline.getBoundingClientRect();
  if (box.height <= 0) return;
  const over = box.bottom + EDIT_CLEARANCE - visibleBottomPx();
  if (over <= 0) return;
  const z = state.zoom || 1;
  const f = state.freeze || { bodyY0: 0 };
  const room = box.top - (wrap.getBoundingClientRect().top + f.bodyY0 * z);
  const move = Math.min(over, Math.max(0, room));
  if (move <= 0) return;
  state.scrollY += move / z;
  clampScroll();
  draw();
}

export function beginEdit(surface: HTMLTextAreaElement, initial?: string, caretAtEnd = false): void {
  if (readOnly()) {
    statusError("this workbook is open for reading only");
    return;
  }
  if (activeCellLocked()) {
    messageBox(PROTECTED_SHEET_TEXT);
    return;
  }
  const owner = pivotBlocks(state.sel.row, state.sel.col);
  if (owner) {
    messageBox(PIVOT_CELL_TEXT);
    return;
  }
  editSurface = surface;
  state.editing = true;
  editHome = { sheet: state.sheet, row: state.sel.row, col: state.sel.col };
  editMode = initial !== undefined ? "Enter" : "Edit";
  refSpans = [];
  valueCompletion = null;
  editOriginal = wasm.session_cell_input(state.sheet, state.sel.row, state.sel.col);
  disarmImeHost();
  if (surface === inline) {
    inline.style.display = "block";
    positionInline();
  }
  const opening = initial !== undefined ? initial : editOriginal;
  if (surface.value !== opening) surface.value = opening;
  surface.focus({ preventScroll: true });
  if (initial === undefined) {
    if (caretAtEnd) surface.setSelectionRange(surface.value.length, surface.value.length);
    else surface.select();
  }
  keepEditVisible();
  updateRefSpans();
  updateCellMode();
}

export function endEdit(refocus = true) {
  const was = editSurface;
  editSurface = null;
  inline._fontKey = null;
  state.editing = false;
  const hadSpans = refSpans.length > 0;
  refSpans = [];
  paintRefTokens();
  for (const surface of [inline, fInput]) {
    const m = refMirrors.get(surface);
    if (m) { m.textContent = ""; m.style.display = "none"; }
    surface.classList.remove("tinted");
  }
  if (was || !imeArmed) inline.style.display = "none";
  hideAutocomplete();
  hideSignatureTip();
  formulaRefDrag = null;
  pointMode = null;
  inline.classList.remove("invalid");
  fInput.classList.remove("invalid");
  if (refocus && was) canvas.focus();
  updateCellMode();
  if (hadSpans) draw();
}
export let traceBlocks: TraceBlock[] = [];
export let traceMode: "prec" | "dep" | null = null;

function toggleTrace(mode: "prec" | "dep"): void {
  if (traceMode === mode) { clearTrace(); return; }
  traceMode = mode;
  try {
    traceBlocks = JSON.parse(
      wasm.session_trace(state.sheet, state.sel.row, state.sel.col, mode === "dep"),
    );
  } catch { traceBlocks = []; }
  const here = traceBlocks.filter((b) => b.s === state.sheet);
  const elsewhere = traceBlocks.length - here.length;
  traceBlocks = here;
  const n = traceBlocks.length;
  const what = mode === "dep"
    ? (n === 1 ? "dependent" : "dependents")
    : (n === 1 ? "precedent" : "precedents");
  status.textContent = n
    ? `${n} ${what}${elsewhere ? ` (+${elsewhere} on other sheets)` : ""}`
    : `no ${mode === "dep" ? "dependents" : "precedents"}`;
  draw();
}

function clearTrace() {
  if (!traceMode && !traceBlocks.length) return;
  traceMode = null;
  traceBlocks = [];
  draw();
}

export const refMirrors = new WeakMap();

export let refSpans: RefSpan[] = [];
export const REF_COLORS = ["#1a73e8", "#e37400", "#0f9d58", "#a142f4", "#d93025", "#12b5cb"];

export function updateRefSpans() {
  const text = editSurface ? editSurface.value : "";
  const next: RefSpan[] = text.startsWith("=") && wasm
    ? (() => { try { return JSON.parse(wasm.formula_ref_spans(text)) as RefSpan[]; } catch { return []; } })()
    : [];
  const same = next.length === refSpans.length &&
    next.every((r, i) => {
      const p = refSpans[i];
      return p && r.r0 === p.r0 && r.c0 === p.c0 && r.r1 === p.r1 && r.c1 === p.c1 && r.sh === p.sh;
    });
  refSpans = next;
  paintRefTokens();
  if (!same) draw();
}

export let pointMode: PointModeState | null = null;

function pointStep(dr: number, dc: number, extend: boolean): boolean {
  if (!editSurface) return false;
  if (!pointMode) {
    if (!refAcceptable()) return false;
    const cur = {
      row: Math.max(0, state.sel.row + dr),
      col: Math.max(0, state.sel.col + dc),
    };
    const at = editSurface.selectionStart;
    pointMode = { anchor: cur, cur, start: at, end: at };
  } else {
    const cur = {
      row: Math.max(0, pointMode.cur.row + dr),
      col: Math.max(0, pointMode.cur.col + dc),
    };
    pointMode.cur = cur;
    if (!extend) pointMode.anchor = cur;
  }
  const a = pointMode.anchor, c = pointMode.cur;
  const r0 = Math.min(a.row, c.row), r1 = Math.max(a.row, c.row);
  const c0 = Math.min(a.col, c.col), c1 = Math.max(a.col, c.col);
  insertRef(r0 === r1 && c0 === c1 ? A1(r0, c0) : `${A1(r0, c0)}:${A1(r1, c1)}`);
  ensureVisible(c.row, c.col);
  draw();
  return true;
}

export const A1_PART = /^(\$?)([A-Za-z]+)(\$?)([0-9]+)$/;

export const A1 = (row: number, col: number): string => colName(col) + (row + 1);

let updateNumberFormatReadout = () => {};
export let liveEl!: HTMLElement;
export const modeEl = {
  get textContent(): string {
    const scope = maybeCurrentScope();
    return scope ? chromeSlice.get(scope).cellMode : "Ready";
  },
  set textContent(v: string | null) {
    const scope = maybeCurrentScope();
    if (scope) chromeSlice.set(scope, { cellMode: String(v ?? "Ready") });
  },
} as unknown as HTMLElement;
let lastAnnounced = "";
function announceCell() {
  if (!liveEl || !wasm) return;
  const ref = A1(state.sel.row, state.sel.col);
  const r = selRect();
  const size = r.r0 === r.r1 && r.c0 === r.c1
    ? ""
    : `, ${r.r1 - r.r0 + 1} by ${r.c1 - r.c0 + 1} selected`;
  let text = "";
  try {
    const it = JSON.parse(wasm.session_cells(state.sheet, state.sel.row, state.sel.col, state.sel.row, state.sel.col))[0];
    text = it && it.t ? it.t : "empty";
  } catch { text = ""; }
  const msg = `${ref}${size}. ${text}`;
  if (msg === lastAnnounced) return;
  lastAnnounced = msg;
  liveEl.textContent = msg;
}

let a11yEl!: HTMLElement;
let a11ySignature = "";

const A11Y_MAX_ROWS = 60;
const A11Y_MAX_COLS = 40;

const a11yCellId = (row: number, col: number): string => `a11y-${row}-${col}`;

const A11Y_MAX_STALE_MS = 250;
let a11ySettle: ReturnType<typeof setTimeout> | number = 0;
let a11yRebuilds = 0;
let a11yFreshAt = 0;
let movingUntil = 0;
export function viewIsMoving() { movingUntil = performance.now() + 90; }

function scheduleA11yGrid() {
  clearTimeout(a11ySettle);
  const now = performance.now();
  if (now >= movingUntil) {
    rebuildA11yGrid();
    return;
  }
  const settle = Math.min(120, Math.max(0, A11Y_MAX_STALE_MS - (now - a11yFreshAt)));
  a11ySettle = setTimeout(() => {
    a11ySettle = 0;
    rebuildA11yGrid();
  }, settle);
}

function rebuildA11yGrid() {
  if (!a11yEl || !wasm || !geo.rowIdx || !geo.colIdx) return;
  a11yRebuilds += 1;
  a11yFreshAt = performance.now();
  const rows = geo.rowIdx.slice(0, A11Y_MAX_ROWS);
  const cols = geo.colIdx.slice(0, A11Y_MAX_COLS);
  if (!rows.length || !cols.length) return;

  const sel = selRect();
  const active = a11yCellId(state.sel.row, state.sel.col);

  const signature = [
    state.sheet, rows[0], rows[rows.length - 1], cols[0], cols[cols.length - 1],
    sel.r0, sel.c0, sel.r1, sel.c1, geoItems.length,
  ].join(",") + "|" + JSON.stringify(geoItems);
  if (signature === a11ySignature) {
    canvas.setAttribute("aria-activedescendant", active);
    return;
  }
  a11ySignature = signature;

  const cells: Record<string, string> = {};
  for (const it of geoItems) cells[it.r + "," + it.c] = String(it.t ?? "");
  setSheetsUi({ a11yGrid: { rows: [...rows], cols: [...cols], cells, sel: { ...sel } } });
  canvas.setAttribute("aria-activedescendant", active);
}

export let extending = false;

function fillSelection(mode: string): void {
  const s = effectiveRange();
  const rows = s.r1 - s.r0 + 1, cols = s.c1 - s.c0 + 1;
  if (rows < 2 && cols < 2) { status.textContent = "select the cells to fill"; return; }
  const down = rows >= cols;
  const src = down
    ? { r0: s.r0, c0: s.c0, r1: s.r0, c1: s.c1 }
    : { r0: s.r0, c0: s.c0, r1: s.r1, c1: s.c0 };
  tryEdit(() => wasm.session_fill_mode(
    state.sheet, src.r0, src.c0, src.r1, src.c1, s.r0, s.c0, s.r1, s.c1, mode));
  lastFill = { src, dst: { ...s } };
  status.textContent = `filled — ${mode}`;
}

export let lastFill: LastFillState | null = null;

function registerShellCommands() {
  const R = registerCommand;
  const span = () => { const r = effectiveRange(); return { r, rows: r.r1 - r.r0 + 1, cols: r.c1 - r.c0 + 1 }; };
  const shift = (insert: boolean, vertical: boolean, label: string) => () => {
    const r = effectiveRange();
    tryEdit(() => wasm.session_shift_cells(state.sheet, r.r0, r.c0, r.r1, r.c1, insert, vertical));
    status.textContent = label.toLowerCase();
  };
  R("edit.paste-special", { label: "Paste Special…", run: () => pasteSpecialDialog(), shortcut: "Ctrl+Alt+V" });
  R("edit.paste-values", { label: "Paste Values", run: () => doPasteMode("values") });
  R("edit.paste-formulas", { label: "Paste Formulas", run: () => doPasteMode("formulas") });
  R("edit.paste-formats", { label: "Paste Formatting", run: () => doPasteMode("formats") });
  R("edit.paste-transpose", { label: "Transpose", run: () => doPasteMode("transpose") });
  R("format.format-cells", { label: "Format Cells…", run: () => formatCellsDialog(), shortcut: "Ctrl+1" });
  R("insert.cells-down", { label: "Insert Cells, Shift Down", run: shift(true, true, "Inserted, shifted down") });
  R("insert.cells-right", { label: "Insert Cells, Shift Right", run: shift(true, false, "Inserted, shifted right") });
  R("insert.delete-cells-up", { label: "Delete Cells, Shift Up", run: shift(false, true, "Deleted, shifted up") });
  R("insert.delete-cells-left", { label: "Delete Cells, Shift Left", run: shift(false, false, "Deleted, shifted left") });
  R("insert.sheet", { label: "Insert Sheet", shortcut: "Shift+F11", run: () => {
    try { switchSheet(wasm.session_add_sheet()); renderTabs(); } catch (e) { statusError(errText(e)); }
  } });
  R("sheet.rename", { label: "Rename Sheet", run: () => {
    const tab = document.querySelectorAll<HTMLElement>("#sheet-tabs .sheet-tab")[state.sheet];
    if (tab) renameSheet(state.sheet, tab);
  } });
  R("format.row-height", { label: "Row Height…", run: () => sizeDialog("row", selRect().r0) });
  R("format.column-width", { label: "Column Width…", run: () => sizeDialog("col", selRect().c0) });
  R("format.autofit-row", { label: "AutoFit Row Height", run: () => {
    const { r } = span(); for (let i = r.r0; i <= r.r1; i++) autofitRow(i); draw();
  } });
  R("format.autofit-column", { label: "AutoFit Column Width", run: () => {
    const { r } = span(); for (let i = r.c0; i <= r.c1; i++) autofitColumn(i); draw();
  } });
  R("formulas.autosum", { label: "AutoSum", shortcut: "Alt+=", run: () => autoSum() });
  R("formulas.insert-function", { label: "Insert Function…", shortcut: "Shift+F3", run: () => insertFunctionDialog() });
  R("formulas.define-name", { label: "Define Name…", run: () => nameDialog() });
  R("edit.replace", { label: "Replace…", shortcut: "Ctrl+H", run: () => openReplace() });
  R("edit.go-to", { label: "Go To…", shortcut: "Ctrl+G", run: () => goToDialog() });
  R("edit.go-to-special", { label: "Go To Special…", run: () => goToSpecialDialog() });
  R("data.goal-seek", { label: "Goal Seek…", run: () => goalSeekDialog() });
  // Under View and, as in Excel, under Developer: one window.
  R("view.macros", { label: "Macros…", shortcut: "Alt+F8", run: () => openMacrosWindow() });
  R("developer.macros", { label: "Macros…", shortcut: "Alt+F8", run: () => openMacrosWindow() });
  R("developer.visual-basic", { label: "Visual Basic", shortcut: "Alt+F11", run: () => openVbaViewer() });
  R("file.trust-center", { label: "Trust Center Settings…", run: () => openTrustCenter() });
  registerRibbonCommands(R);
}

const fnRecent = ["SUM", "AVERAGE", "IF", "HYPERLINK", "COUNT", "MAX", "SIN", "SUMIF", "PMT", "STDEV"];
let fnInfo: Record<string, FnInfoEntry> | null = null;
let fnCategories: string[] | null = null;
let builtinFnInfo: Record<string, FnInfoEntry> | null = null;
let builtinFnCategories: string[] | null = null;
let customFns: ReturnType<typeof customFunctionInfo> = [];

async function loadFnInfo(): Promise<void> {
  if (!builtinFnInfo) ({ FN_INFO: builtinFnInfo, FN_CATEGORIES: builtinFnCategories } = await import("./fn-info"));
  if (!fnCatalog) { try { fnCatalog = JSON.parse(wasm.function_catalog()); } catch { fnCatalog = []; } }
  customFns = customFunctionInfo();
  const info: Record<string, FnInfoEntry> = Object.assign(Object.create(null), builtinFnInfo);
  fnInfo = info;
  for (const f of customFns) {
    if (info[f.name]) continue;
    const args: [string, string][] = (f.params || []).map((p) => [
      p.optional ? `[${p.name}]` : p.name,
      p.description || `${p.type || "any"}`,
    ]);
    info[f.name] = ["User Defined", f.description || "A custom function defined in this workbook.", args, 0];
  }
  fnCategories = (builtinFnCategories ?? []).slice();
  if (!fnCategories.includes("User Defined")) {
    const at = fnCategories.indexOf("Engineering");
    fnCategories.splice(at < 0 ? fnCategories.length : at, 0, "User Defined");
  }
}

function implementedFns(): string[] {
  const info = fnInfo;
  const builtin = (fnCatalog || []).map((f) => f.n).filter((n) => !!info?.[n]);
  return [...builtin, ...customFns.map((f) => f.name).filter((n) => !builtin.includes(n))].sort();
}

export async function functionLibrary(category: string): Promise<{ name: string; title: string }[]> {
  await loadFnInfo();
  const info = fnInfo!;
  const all = implementedFns();
  const names = category === "Most Recently Used"
    ? fnRecent.filter((n) => info[n] && all.includes(n))
    : all.filter((n) => info[n][0] === category);
  return names.map((name) => ({ name, title: `${fnSyntax(name)}\n${info[name][1]}` }));
}

export async function chooseFunction(name: string): Promise<void> {
  await loadFnInfo();
  if (!fnInfo?.[name]) return;
  const at = fnRecent.indexOf(name);
  if (at >= 0) fnRecent.splice(at, 1);
  fnRecent.unshift(name);
  fnRecent.length = Math.min(fnRecent.length, 10);
  setSheetsUi({ modal: { kind: "insertFunction" } });
}

export function fnSyntax(name: string): string {
  const [, , args, rep] = fnInfo![name];
  const names = args.map(([a]) => a.replace(/^\[|\]$/g, "").toLowerCase());
  return `${name}(${names.join(",")}${rep ? ",..." : ""})`;
}

export function getFnInfoState() {
  return { info: fnInfo, categories: fnCategories, recent: fnRecent, implemented: implementedFns() };
}

export async function ensureFnInfoLoaded(): Promise<void> {
  await loadFnInfo();
}

export function insertFunctionCall(call: string): void {
  const editing = editSurface;
  if (editing && editing.isConnected) {
    const v = editing.value;
    const at = editing.selectionStart ?? v.length;
    const pre = v.slice(0, at) || "=";
    editing.value = pre + call + v.slice(editing.selectionEnd ?? at);
    editing.focus();
    const caret = (pre + call).length;
    editing.setSelectionRange(caret, caret);
    updateRefSpans();
    return;
  }
  commit("=" + call, false);
  canvas?.focus();
}

export async function insertFunctionDialog(): Promise<void> {
  await loadFnInfo();
  setSheetsUi({ modal: { kind: "insertFunction" } });
}

let fnCatalog: { n: string; sig: string; d?: string }[] | null = null;

function withCustomFns(catalog: { n: string; sig: string; d?: string }[]): { n: string; sig: string; d?: string }[] {
  const custom = customFunctionInfo();
  if (!custom.length) return catalog;
  const builtin = new Set(catalog.map((f) => f.n));
  const extra = custom
    .filter((f) => !builtin.has(f.name))
    .map((f) => ({ n: f.name, sig: `${f.name}(${(f.params || []).map((p) => (p.optional ? `[${p.name}]` : p.name)).join(", ")})` }));
  return [...catalog, ...extra].sort((a, b) => (a.n < b.n ? -1 : a.n > b.n ? 1 : 0));
}
export let acState: AcState | null = null;
export let formulaRefDrag: FormulaRefDrag | null = null;
export let acEl!: HTMLElement;

function nameEntries(home: number): AcMatch[] {
  const out: AcMatch[] = [];
  const seen = new Set<string>();
  let names: { name?: string; sheet: number; hidden?: boolean; refersTo?: string }[] = [];
  try { names = JSON.parse(wasm.session_names()); } catch {}
  names.sort((a, b) => Number(b.sheet === home) - Number(a.sheet === home));
  for (const n of names) {
    if (n.hidden || !n.name) continue;
    if (n.sheet !== -1 && n.sheet !== home) continue;
    const key = n.name.toUpperCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ n: n.name, sig: n.refersTo ? `=${n.refersTo}` : "", kind: "name" });
  }
  let count = 0;
  try { count = JSON.parse(wasm.session_sheet_names()).length; } catch {}
  for (let i = 0; i < count; i++) {
    let tables: { name?: string }[] = [];
    try { tables = JSON.parse(wasm.session_tables(i)); } catch {}
    for (const t of tables) {
      if (!t.name) continue;
      const key = t.name.toUpperCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ n: t.name, sig: "", kind: "table" });
    }
  }
  return out;
}

function showAutocomplete(): void {
  const tok = currentFnToken();
  if (!tok) { hideAutocomplete(); return; }
  if (!fnCatalog) { try { fnCatalog = JSON.parse(wasm.function_catalog()); } catch { fnCatalog = []; } }
  const up = tok.text.toUpperCase();
  const fns: AcMatch[] = withCustomFns(fnCatalog ?? []).filter((f) => f.n.startsWith(up)).map((f) => ({ ...f, kind: "function" }));
  const named = nameEntries(editHome ? editHome.sheet : state.sheet).filter((f) => f.n.toUpperCase().startsWith(up));
  const order: Record<string, number> = { function: 0, name: 1, table: 2 };
  const matches = [...fns, ...named]
    .sort((a, b) => {
      const x = a.n.toUpperCase(), y = b.n.toUpperCase();
      return x < y ? -1 : x > y ? 1 : (order[a.kind ?? "function"] ?? 0) - (order[b.kind ?? "function"] ?? 0);
    })
    .slice(0, 50);
  if (!matches.length) { hideAutocomplete(); return; }
  acState = { matches, idx: 0, start: tok.start };
  renderAutocomplete();
}

export function hideAutocomplete(): void {
  acState = null;
  setSheetsUi({ acMenu: null });
}

export function updateSignatureTip(): void {
  const call = acState ? null : callAtCaret();
  if (!call) { setSheetsUi({ sigTip: null }); return; }
  if (!fnCatalog) { try { fnCatalog = JSON.parse(wasm.function_catalog()); } catch { fnCatalog = []; } }
  const fn = withCustomFns(fnCatalog ?? []).find((f) => f.n === call.name);
  if (!fn) { setSheetsUi({ sigTip: null }); return; }
  const inner = /\(([^]*)\)\s*$/.exec(fn.sig);
  const params = inner ? inner[1].split(",").map((a) => a.trim()) : [];
  const a = caretAnchor(editSurface, call.at);
  setSheetsUi({
    sigTip: {
      x: Math.max(4, Math.min(a.left, window.innerWidth - 320)),
      y: a.top + 2,
      name: fn.n,
      params,
      activeParam: call.arg,
      desc: fn.d ?? "",
    },
  });
}

export let tabsEl!: HTMLElement;

export const sheetViews = new Map();

export function addSheetAction(): void {
  try {
    const i = wasm.session_add_sheet();
    switchSheet(i);
    renderTabs();
  } catch (e) { statusError(errText(e)); }
}

export function renameSheetByName(i: number, nextName: string): void {
  const trimmed = nextName.trim();
  if (!trimmed) return;
  try {
    wasm.session_rename_sheet(i, trimmed);
    renderTabs();
    draw();
  } catch (e) {
    statusError(errText(e));
  }
}

export function openAllSheetsMenu(x: number, y: number): void {
  closeSheetMenu();
  let names: string[] = [];
  let vis: string[] = [];
  let prot: boolean[] = [];
  try { names = JSON.parse(wasm.session_sheet_names()) as string[]; } catch {}
  try { vis = JSON.parse(wasm.session_sheet_visibility()) as string[]; } catch {}
  try { prot = JSON.parse(wasm.session_sheet_protected()) as boolean[]; } catch {}
  setSheetsUi({
    contextMenu: {
      x,
      y,
      items: names.map((n, idx) => {
        const hiddenHere = (vis[idx] || "visible") !== "visible";
        return {
          label: n + (hiddenHere ? " (hidden)" : "") + (prot[idx] ? " [protected]" : ""),
          checked: idx === state.sheet,
          onSelect: () => {
            closeSheetMenu();
            if (hiddenHere) {
              try { wasm.session_set_sheet_visibility(idx, "visible"); }
              catch (err) { statusError(errText(err)); return; }
            }
            switchSheet(idx);
            renderTabs();
            draw();
          },
        };
      }),
    },
  });
}

export function renderTabs(): void {
  const names = JSON.parse(wasm.session_sheet_names()) as string[];
  let vis: string[] = [];
  try { vis = JSON.parse(wasm.session_sheet_visibility()); } catch {}
  let prot: boolean[] = [];
  try { prot = JSON.parse(wasm.session_sheet_protected()); } catch {}
  if (state.sheet >= names.length) state.sheet = names.length - 1;
  if (vis[state.sheet] && vis[state.sheet] !== "visible") {
    const firstVisible = names.findIndex((_, i) => (vis[i] || "visible") === "visible");
    if (firstVisible >= 0) state.sheet = firstVisible;
  }
  try { wasm.session_set_active_sheet(state.sheet); } catch {}
  const sheets = names.map((name, i) => {
    let tc = "";
    try { tc = wasm.session_tab_color(i); } catch {}
    return {
      index: i,
      name,
      visible: (vis[i] || "visible") === "visible",
      protected: Boolean(prot[i]),
      color: tc ? "#" + tc : "",
    };
  });
  setSheetsUi({ sheets, activeSheet: state.sheet });
}

let fxSizer: FormulaBarSizer | null = null;
export function toggleFormulaBarExpanded() {
  if (!fxSizer) return false;
  return fxSizer.toggle();
}

export function caretAnchor(surface: HTMLTextAreaElement | null, at: number): { left: number; top: number } {
  if (surface === fInput) {
    const c = caretPoint(fInput, at);
    if (c) {
      const r = fInput.getBoundingClientRect();
      return { left: c.x, top: Math.min(Math.max(c.bottom, r.top), r.bottom) };
    }
  }
  const r = (surface ?? inline).getBoundingClientRect();
  return { left: r.left, top: r.bottom };
}

export function selectCommentedCells() {
  let cells = [];
  try { cells = JSON.parse(wasm.session_comments(state.sheet, 0, 0, 1048575, 16383)); }
  catch (err) { statusError(errText(err)); return; }
  if (!cells.length) { status.textContent = "no cells with notes on this sheet"; return; }
  select(cells[cells.length - 1].r, cells[cells.length - 1].c);
  for (let i = cells.length - 2; i >= 0; i -= 1) addRange(cells[i].r, cells[i].c);
  status.textContent = cells.length === 1
    ? "1 cell with a note" : `${cells.length} cells with notes`;
}

const PICK_LIST_SCAN = 1000;

export function columnEntries(sheet: number, row: number, col: number): string[] {
  const seen = new Set<string>();
  const values: string[] = [];
  const scan = (step: number): void => {
    for (let i = 1; i <= PICK_LIST_SCAN; i += 1) {
      const r = row + i * step;
      if (r < 0) break;
      let v = "";
      try { v = wasm.session_cell_input(sheet, r, col); } catch { break; }
      if (!v) break;
      if (v.startsWith("=")) continue;
      if (wasm.session_cell_value_kind(sheet, r, col) !== "text") continue;
      if (v.trim() === "" || Number.isFinite(Number(v)) || /^(true|false)$/i.test(v.trim())) continue;
      if (seen.has(v)) continue;
      seen.add(v);
      values.push(v);
    }
  };
  scan(-1);
  scan(1);
  return values;
}

let valueCompletion: string | null = null;

export function completeCellValue(surface: HTMLTextAreaElement | null): void {
  valueCompletion = null;
  if (!surface || surface !== editSurface || !editHome || !wasm) return;
  const text = surface.value;
  if (!text || text.startsWith("=") || text.includes("\n")) return;
  if (surface.selectionStart !== text.length || surface.selectionEnd !== text.length) return;
  const low = text.toLowerCase();
  const hits = new Map();
  for (const v of columnEntries(editHome.sheet, editHome.row, editHome.col)) {
    const k = v.toLowerCase();
    if (k.startsWith(low) && !hits.has(k)) hits.set(k, v);
  }
  if (hits.size !== 1) return;
  const [entry] = hits.values();
  valueCompletion = entry;
  if (entry.length === text.length) return;
  surface.value = text + entry.slice(text.length);
  surface.setSelectionRange(text.length, surface.value.length);
  mirrorEdit();
  if (surface === inline) positionInline();
}

export function completedValue(value: string): string {
  const entry = valueCompletion;
  valueCompletion = null;
  return entry && typeof value === "string" && value.toLowerCase() === entry.toLowerCase() ? entry : value;
}

export function openColumnPickList(): void {
  const col = state.sel.col;
  const values = columnEntries(state.sheet, state.sel.row, col);
  if (!values.length) { status.textContent = "no entries in this column to pick from"; return; }
  values.sort((a, b) => a.localeCompare(b));
  closeSheetMenu();
  const rect = canvas.getBoundingClientRect();
  const z = state.zoom || 1;
  const x = colXAt(col) ?? 0;
  const y = rowYAt(state.sel.row) ?? 0;
  setSheetsUi({
    contextMenu: {
      x: rect.left + x * z,
      y: rect.top + (y + (rowHAt(state.sel.row) ?? 0)) * z,
      items: values.map((val) => ({
        label: val,
        onSelect: () => {
          closeSheetMenu();
          tryEdit(() => wasm.session_set_cell(state.sheet, state.sel.row, state.sel.col, val));
          canvas.focus();
        },
      })),
    },
  });
}

async function exportPdf() {
  try {
    status.textContent = "exporting PDF…";
    await ensureExportFonts(state.sheet);
    const bytes = wasm.session_export_pdf(state.sheet);
    const loss = wasm.session_export_pdf_loss(state.sheet);
    const base = (documentName() || "workbook").replace(/\.[^.]+$/, "");
    await download(bytes, `${base}.pdf`, "application/pdf");
    status.textContent = loss ? `exported PDF — ${loss}` : "exported PDF";
  } catch (e) {
    status.textContent = `PDF export failed: ${errText(e)}`;
  }
}

function wireEvents() {
  document.addEventListener("paste", (e) => {
    const target = e.target;
    const gridHost = (e.composedPath?.()[0] ?? target) === inline && imeArmed && !editSurface;
    if (!gridHost && target instanceof Element && /^(input|textarea)$/i.test(target.tagName ?? "")) return;
    if (!gridHost && target instanceof HTMLElement && target.isContentEditable) return;
    e.preventDefault();
    void doPaste(e);
  }, { signal: editorSignal() });

  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    const px = (e.clientX - rect.left) / state.zoom;
    const py = (e.clientY - rect.top) / state.zoom;
    const fb = filterButtonAt(px, py);
    if (!fb) return;
    e.stopPropagation();
    openColumnFilter(
      fb.col,
      rect.left + fb.x * state.zoom,
      rect.top + (fb.y + fb.h) * state.zoom,
    );
  });

  const grabbableHeaderAt = (px: number, py: number): boolean => {
    const sr = selRect();
    if (py < HH && px >= HW) {
      const c = colAtX(px);
      return state.selKind === "cols" && c >= sr.c0 && c <= sr.c1;
    }
    if (px < HW && py >= HH) {
      const r = rowAtY(py);
      return state.selKind === "rows" && r >= sr.r0 && r <= sr.r1;
    }
    return false;
  };

  canvas.addEventListener("mousedown", (e) => {
    const rect = canvas.getBoundingClientRect();
    const px = (e.clientX - rect.left) / state.zoom;
    const py = (e.clientY - rect.top) / state.zoom;
    if (!refAcceptable() && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
      const hit = cellAt(px, py);
      if (hit && linkCells.has(hit.row + "," + hit.col)) {
        e.preventDefault();
        select(hit.row, hit.col);
        draw();
        const press: { row: number; col: number; held: boolean; timer?: ReturnType<typeof setTimeout> | number } = { row: hit.row, col: hit.col, held: false };
        press.timer = setTimeout(() => {
          press.held = true;
          canvas.style.cursor = "cell";
        }, LINK_HOLD_MS);
        linkPress = press;
        return;
      }
    }
    if (refAcceptable() && editSurface) {
      const hit = cellAt(px, py);
      if (hit) {
        e.preventDefault();
        formulaRefDrag = { anchor: hit, start: editSurface.selectionStart, end: editSurface.selectionStart };
        insertRef(A1(hit.row, hit.col));
        hideAutocomplete();
        return;
      }
    }
    if (e.button === 0 && chartMouseDown(px, py)) {
      if (editSurface && !commit(editSurface.value, false)) return;
      e.preventDefault();
      canvas.focus();
      return;
    }
    const ot = outlineToggleAt(px, py);
    if (ot) {
      tryEdit(() => wasm.session_toggle_outline(state.sheet, ot.index, ot.columns));
      return;
    }
    const hm = hiddenMarkAt(px, py);
    if (hm) { unhideMark(hm); return; }
    if (filterButtonAt(px, py)) {
      if (editSurface && !commit(editSurface.value, false)) return;
      e.preventDefault();
      return;
    }
    if (validationChevron) {
      const c = validationChevron;
      if (px >= c.x && px <= c.x + c.w && py >= c.y && py <= c.y + c.h) {
        openValidationMenu(); canvas.focus(); return;
      }
    }
    if (editSurface && !commit(editSurface.value, false)) return;
    if (fillHandleRect && Math.abs(px - fillHandleRect.x) <= 5 && Math.abs(py - fillHandleRect.y) <= 5) {
      endInline();
      state.fill = { src: selRect(), dst: null };
      canvas.focus();
      return;
    }
    const fh = freezeHit(px, py);
    if (fh) { endInline(); state.freezeDrag = { axis: fh.axis, px, py }; return; }
    const hb = boundaryAt(px, py);
    if (hb) {
      endInline();
      const cur = hb.axis === "col"
        ? JSON.parse(wasm.session_col_px(state.sheet, hb.index, 1))[0] || COL_W
        : JSON.parse(wasm.session_row_px(state.sheet, hb.index, 1))[0] || ROW_H;
      const r = selRect();
      let scope: "one" | "all" | "band" = "one", b0 = hb.index, b1 = hb.index;
      if (state.selKind === "all") scope = "all";
      else if (hb.axis === "col" && state.selKind === "cols" && hb.index >= r.c0 && hb.index <= r.c1) { scope = "band"; b0 = r.c0; b1 = r.c1; }
      else if (hb.axis === "row" && state.selKind === "rows" && hb.index >= r.r0 && hb.index <= r.r1) { scope = "band"; b0 = r.r0; b1 = r.r1; }
      state.resize = { axis: hb.axis, index: hb.index, previewPx: cur, originPx: cur, scope, b0, b1 };
      return;
    }
    const fnew = freezeHandleAt(px, py);
    if (fnew) { endInline(); state.freezeDrag = { axis: fnew.axis, px, py }; return; }
    if (px < HW && py < HH) { selectAll(); canvas.focus(); return; }
    if (py < HH && px >= HW && e.button !== 0) return;
    if (px < HW && py >= HH && e.button !== 0) return;
    if (py < HH && px >= HW) {
      endInline();
      const c = colAtX(px);
      const sr = selRect();
      if (state.selKind === "cols" && !e.shiftKey && !e.metaKey && !e.ctrlKey
          && c >= sr.c0 && c <= sr.c1) {
        state.moveDrag = {
          axis: "col", at: sr.c0, count: sr.c1 - sr.c0 + 1, before: sr.c0,
          px0: px, py0: py,
        };
        state.dragging = true;
        canvas.style.cursor = "grabbing";
        canvas.focus();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey) addColumnRange(c);
      else selectColumn(c, e.shiftKey);
      state.headerDrag = "col";
      state.dragging = true;
      canvas.focus();
      return;
    }
    if (px < HW && py >= HH) {
      endInline();
      const r = rowAtY(py);
      const sr = selRect();
      if (state.selKind === "rows" && !e.shiftKey && !e.metaKey && !e.ctrlKey
          && r >= sr.r0 && r <= sr.r1) {
        state.moveDrag = {
          axis: "row", at: sr.r0, count: sr.r1 - sr.r0 + 1, before: sr.r0,
          px0: px, py0: py,
        };
        state.dragging = true;
        canvas.style.cursor = "grabbing";
        canvas.focus();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey) addRowRange(r);
      else selectRow(r, e.shiftKey);
      state.headerDrag = "row";
      state.dragging = true;
      canvas.focus();
      return;
    }
    const hit = cellAt(px, py);
    if (hit && e.button === 0) {
      endInline();
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey) { if (addRange(hit.row, hit.col)) state.dragging = true; }
      else if (e.shiftKey) extend(hit.row, hit.col);
      else { select(hit.row, hit.col); state.dragging = true; }
      canvas.focus();
    } else if (hit) {
      canvas.focus();
    }
  });
  canvas.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    const px = (e.clientX - rect.left) / state.zoom;
    const py = (e.clientY - rect.top) / state.zoom;
    if (chartDrag) { chartDrag.px = px; chartDrag.py = py; draw(); return; }
    if (state.freezeDrag) { state.freezeDrag.px = px; state.freezeDrag.py = py; draw(); return; }
    if (state.moveDrag) {
      const d = state.moveDrag;
      d.px = px;
      d.py = py;
      if (d.axis === "col") {
        const c = Math.max(0, colAtX(px));
        const cx = colXAt(c);
        const mid = cx !== undefined ? cx + colWAt(c) / 2 : px;
        d.before = px > mid ? c + 1 : c;
      } else {
        const r = Math.max(0, rowAtY(py));
        const ry = rowYAt(r);
        const mid = ry !== undefined ? ry + rowHAt(r) / 2 : py;
        d.before = py > mid ? r + 1 : r;
      }
      draw();
      return;
    }
    if (state.resize) { updateResize(px, py); return; }
    if (state.fill || formulaRefDrag) {
      dragPos = { px, py };
      const { cx, cy } = dragTargetXY();
      if (state.fill) updateFill(cx, cy);
      else updateRefDrag(cx, cy);
      maybeAutoScroll();
      return;
    }
    if (state.dragging && state.headerDrag) {
      dragPos = { px, py };
      if (state.headerDrag === "col") {
        const c = colAtX(Math.max(HW + 1, px));
        if (c !== state.sel.col) selectColumn(c, true);
      } else {
        const r = rowAtY(Math.max(HH + 1, py));
        if (r !== state.sel.row) selectRow(r, true);
      }
      maybeAutoScroll();
      return;
    }
    if (state.dragging) {
      dragPos = { px, py };
      const f = state.freeze || { bodyX0: HW, bodyY0: HH };
      const cx = Math.min(Math.max(px, f.bodyX0 + 1), rect.width - 2);
      const cy = Math.min(Math.max(py, f.bodyY0 + 1), rect.height - 2);
      const hit = cellAt(cx, cy);
      if (hit && (hit.row !== state.sel.row || hit.col !== state.sel.col)) {
        state.sel = { row: hit.row, col: hit.col };
        state.selKind = "cells";
        draw();
      }
      maybeAutoScroll();
      return;
    }
    if (fillHandleRect && Math.abs(px - fillHandleRect.x) <= 5 && Math.abs(py - fillHandleRect.y) <= 5) {
      canvas.style.cursor = "crosshair";
      return;
    }
    if (outlineToggleAt(px, py)) { canvas.style.cursor = "pointer"; return; }
    const hmh = hiddenMarkAt(px, py);
    if (hmh) {
      canvas.style.cursor = "pointer";
      const n = hmh.mark.to - hmh.mark.from + 1;
      const what = hmh.axis === "col" ? "column" : "row";
      status.textContent = `${n} hidden ${what}${n === 1 ? "" : "s"} — click to show`;
      return;
    }
    const fh = freezeHit(px, py);
    const hb = fh ? null : boundaryAt(px, py);
    const fnew = freezeHandleAt(px, py);
    const resizeHit = fnew || fh || hb;
    canvas.style.cursor = resizeHit
      ? (resizeHit.axis === "col" ? "col-resize" : "row-resize")
      : grabbableHeaderAt(px, py) ? "grab"
      : "cell";
    const hit = !hb && py >= HH && px >= HW ? cellAt(px, py) : null;
    if (noteEditor) {
      setSheetsUi({ commentTip: null });
    } else if (hit && errorCells.has(hit.row + "," + hit.col)) {
      let code = "", input = "";
      try {
        code = JSON.parse(wasm.session_cells(state.sheet, hit.row, hit.col, hit.row, hit.col))[0]?.t || "";
        input = wasm.session_cell_input(state.sheet, hit.row, hit.col);
      } catch {}
      const help = ERROR_HELP[code] || "This formula could not be calculated.";
      setSheetsUi({
        commentTip: {
          x: px + 14,
          y: py + 8,
          text: input.startsWith("=") ? `${code} — ${help}\n${input}` : `${code} — ${help}`,
        },
      });
    } else if (hit && cellAuthor(hit.row, hit.col)) {
      setSheetsUi({
        commentTip: {
          x: px + 14,
          y: py + 8,
          text: `Last changed by ${cellAuthor(hit.row, hit.col)},\nsince this file was opened.`,
        },
      });
    } else if (hit && numericTextCells.has(hit.row + "," + hit.col)) {
      setSheetsUi({
        commentTip: {
          x: px + 14,
          y: py + 8,
          text: "Number stored as text — SUM and AVERAGE skip this cell.\nData ▸ Convert text to numbers fixes the selection.",
        },
      });
    } else if (hit && linkCells.has(hit.row + "," + hit.col)) {
      let link = null;
      try { link = JSON.parse(wasm.session_hyperlink_at(state.sheet, hit.row, hit.col)); } catch {}
      const dest = link && (link.tooltip || link.target || link.location);
      if (dest) {
        setSheetsUi({ commentTip: { x: px + 14, y: py + 8, text: dest } });
        canvas.style.cursor = "pointer";
      } else setSheetsUi({ commentTip: null });
    } else if (hit && commentCells.has(hit.row + "," + hit.col)) {
      const t = readThread(hit.row, hit.col);
      if (t && t.text && !isThreadedComment(t)) showNoteTip(hit.row, hit.col, t);
      else if (t && t.text) {
        const line = (e: { author?: string; text?: string }): string => (e.author ? `${e.author}: ` : "") + (e.text ?? "");
        const lines = [line(t), ...(t.replies ?? []).map(line)];
        if (t.resolved) lines.unshift("✓ Resolved");
        setSheetsUi({ commentTip: { x: px + 14, y: py + 8, text: lines.join("\n") } });
      } else setSheetsUi({ commentTip: null });
    } else {
      setSheetsUi({ commentTip: null });
    }
  });
  window.addEventListener("mouseup", (e) => {
    if (linkPress) {
      const press = linkPress;
      linkPress = null;
      clearTimeout(press.timer);
      const rect = canvas.getBoundingClientRect();
      const at = cellAt((e.clientX - rect.left) / state.zoom, (e.clientY - rect.top) / state.zoom);
      if (!press.held && at && at.row === press.row && at.col === press.col) {
        followHyperlink(press.row, press.col);
        draw();
      }
      return;
    }
    if (chartDrag) { chartMouseUp(); return; }
    if (state.moveDrag) {
      const d = state.moveDrag;
      state.moveDrag = null;
      state.dragging = false;
      const inside = d.before >= d.at && d.before <= d.at + d.count;
      if (!inside) {
        try {
          if (d.axis === "col") wasm.session_move_columns(state.sheet, d.at, d.count, d.before);
          else wasm.session_move_rows(state.sheet, d.at, d.count, d.before);
          const landed = d.before < d.at ? d.before : d.before - d.count;
          if (d.axis === "col") selectColumn(landed, false), extend(selRect().r1, landed + d.count - 1);
          else selectRow(landed, false), extend(landed + d.count - 1, selRect().c1);
          status.textContent = d.axis === "col"
            ? `moved ${d.count} column${d.count === 1 ? "" : "s"}`
            : `moved ${d.count} row${d.count === 1 ? "" : "s"}`;
        } catch (why) { statusError(errText(why)); }
        invalidateGrowth();
      }
      {
        const r = canvas.getBoundingClientRect();
        const ux = (e.clientX - r.left) / state.zoom;
        const uy = (e.clientY - r.top) / state.zoom;
        canvas.style.cursor = grabbableHeaderAt(ux, uy) ? "grab" : "cell";
      }
      draw();
      return;
    }
    if (state.freezeDrag) {
      const d = state.freezeDrag;
      state.freezeDrag = null;
      commitFreezeDrag(d.axis, d.px, d.py);
      renderTabs();
      draw();
      return;
    }
    if (formulaRefDrag) {
      const caret = formulaRefDrag.end;
      formulaRefDrag = null;
      dragPos = null;
      stopAutoScroll();
      const surface = editSurface ?? inline;
      surface.focus();
      surface.setSelectionRange(caret, caret);
      return;
    }
    if (state.resize) {
      const r = state.resize;
      state.resize = null;
      invalidateGrowth();
      const px = r.previewPx;
      try {
        if (r.scope === "one" && r.originPx !== undefined) {
          wasm.session_preview_line_size(state.sheet, r.index, r.originPx, r.axis === "col");
        }
        if (r.axis === "col") {
          if (r.scope === "all") wasm.session_set_all_col_width(state.sheet, px);
          else if (r.scope === "band") wasm.session_set_col_width_range(state.sheet, r.b0 ?? r.index, r.b1 ?? r.index, px);
          else wasm.session_set_col_width(state.sheet, r.index, px);
        } else {
          if (r.scope === "all") wasm.session_set_all_row_height(state.sheet, px);
          else if (r.scope === "band") wasm.session_set_row_height_range(state.sheet, r.b0 ?? r.index, r.b1 ?? r.index, px);
          else wasm.session_set_row_height(state.sheet, r.index, px);
        }
      } catch (e) { statusError(errText(e)); }
      draw();
    }
    if (state.fill) {
      const f = state.fill;
      state.fill = null;
      const d = f.dst;
      if (d && (d.r0 !== f.src.r0 || d.c0 !== f.src.c0 || d.r1 !== f.src.r1 || d.c1 !== f.src.c1)) {
        const mode = (e.ctrlKey || e.metaKey) ? "copy" : "auto";
        try {
          wasm.session_fill_mode(state.sheet, f.src.r0, f.src.c0, f.src.r1, f.src.c1,
                                 d.r0, d.c0, d.r1, d.c1, mode);
        } catch (err) { statusError(errText(err)); }
        state.anchor = { row: d.r0, col: d.c0 };
        state.sel = { row: d.r1, col: d.c1 };
        state.selKind = "cells";
        lastFill = { src: f.src, dst: d };
        showFillOptions(d);
      }
      draw();
    }
    const wasDragging = state.dragging || state.headerDrag;
    state.dragging = false;
    state.headerDrag = null;
    dragPos = null;
    stopAutoScroll();
    if (painter && wasDragging) applyPainter(effectiveRange());
  }, { signal: editorSignal() });

  let drawFrame = 0;
  const scheduleDraw = () => {
    if (drawFrame) return;
    drawFrame = requestAnimationFrame(() => { drawFrame = 0; draw(); });
  };

  let sbDrag: { axis: "v" | "h"; start: number; scroll0: number } | null = null;
  const startThumb = (axis: "v" | "h", el: HTMLElement) => (e: MouseEvent) => {
    e.preventDefault();
    const start = axis === "v" ? e.clientY : e.clientX;
    sbDrag = { axis, start, scroll0: axis === "v" ? state.scrollY : state.scrollX };
    el.classList.add("drag");
  };
  vthumb.addEventListener("mousedown", startThumb("v", vthumb));
  hthumb.addEventListener("mousedown", startThumb("h", hthumb));
  const pageFromTrack = (axis: "v" | "h", track: HTMLElement, thumb: HTMLElement) => (e: MouseEvent) => {
    if (e.target !== track) return;
    const v = { w: wrap.clientWidth / state.zoom, h: wrap.clientHeight / state.zoom };
    const page = axis === "v" ? Math.max(1, v.h - HH) : Math.max(1, v.w - HW);
    const r = thumb.getBoundingClientRect();
    const before = axis === "v" ? e.clientY < r.top : e.clientX < r.left;
    if (axis === "v") state.scrollY = Math.max(0, state.scrollY + (before ? -page : page));
    else state.scrollX = Math.max(0, state.scrollX + (before ? -page : page));
    clampScroll();
    draw();
  };
  vscroll.addEventListener("mousedown", pageFromTrack("v", vscroll, vthumb));
  hscroll.addEventListener("mousedown", pageFromTrack("h", hscroll, hthumb));
  window.addEventListener("mousemove", (e) => {
    if (!sbDrag) return;
    if (sbDrag.axis === "v") {
      const d = e.clientY - sbDrag.start;
      state.scrollY = Math.max(0, sbDrag.scroll0 + (d / scrollMeta.vSpan) * scrollMeta.maxScrollY);
    } else {
      const d = e.clientX - sbDrag.start;
      state.scrollX = Math.max(0, sbDrag.scroll0 + (d / scrollMeta.hSpan) * scrollMeta.maxScrollX);
    }
    scheduleDraw();
  }, { signal: editorSignal() });
  window.addEventListener("mouseup", () => {
    if (sbDrag) { vthumb.classList.remove("drag"); hthumb.classList.remove("drag"); sbDrag = null; }
  }, { signal: editorSignal() });
  let keyMenuAt = -Infinity;
  const keyboardMenu = () => {
    keyMenuAt = performance.now();
    endInline();
    ensureVisible();
    draw();
    const rect = canvas.getBoundingClientRect();
    const z = state.zoom;
    const { row, col } = state.sel;
    const x = rect.left + ((colXAt(col) ?? HW) + Math.min(colWAt(col) ?? 0, 24)) * z;
    const y = rect.top + ((rowYAt(row) ?? HH) + (rowHAt(row) ?? 0)) * z;
    if (state.selKind === "cols") headerMenu("col", x, y, true);
    else if (state.selKind === "rows") headerMenu("row", x, y, true);
    else cellMenu(x, y, true);
  };
  const onGridMenuKey = (e: KeyboardEvent): boolean => {
    if (state.editing) return false;
    const menuKey = e.key === "ContextMenu" || (e.key === "F10" && e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey);
    if (!menuKey) return false;
    e.preventDefault();
    e.stopImmediatePropagation();
    keyboardMenu();
    return true;
  };
  canvas.addEventListener("keydown", onGridMenuKey);
  canvas.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    const fromKeys = performance.now() - keyMenuAt < 1000 ||
      (typeof PointerEvent !== "undefined" && e instanceof PointerEvent && e.pointerId === -1 && e.pointerType === "") ||
      (e as MouseEvent & { mozInputSource?: number }).mozInputSource === 6;
    if (fromKeys) {
      if (!getSheetsUi()?.contextMenu) keyboardMenu();
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const px = (e.clientX - rect.left) / state.zoom, py = (e.clientY - rect.top) / state.zoom;
    if (HH && py < HH && px >= HW) {
      const col = colAtX(px);
      const covered = (selectedBands("col") ?? []).some(([lo, hi]) => col >= lo && col <= hi);
      if (!covered) selectColumn(col, false);
      headerMenu("col", e.clientX, e.clientY);
      return;
    }
    if (HW && px < HW && py >= HH) {
      const row = rowAtY(py);
      const covered = (selectedBands("row") ?? []).some(([lo, hi]) => row >= lo && row <= hi);
      if (!covered) selectRow(row, false);
      headerMenu("row", e.clientX, e.clientY);
      return;
    }
    if (HW && HH && px < HW && py < HH) { selectAll(); cellMenu(e.clientX, e.clientY); return; }
    const hit = cellAt(px, py);
    if (hit && state.selKind === "cells") {
      const inside = allRanges().some(
        (r) => hit.row >= r.r0 && hit.row <= r.r1 && hit.col >= r.c0 && hit.col <= r.c1);
      if (!inside) select(hit.row, hit.col);
    }
    cellMenu(e.clientX, e.clientY);
  });
  canvas.addEventListener("dblclick", (e) => {
    const rect = canvas.getBoundingClientRect();
    const px = (e.clientX - rect.left) / state.zoom;
    const py = (e.clientY - rect.top) / state.zoom;
    if (fillHandleRect && Math.abs(px - fillHandleRect.x) <= 5 && Math.abs(py - fillHandleRect.y) <= 5) {
      autofillToNeighbour();
      return;
    }
    const hmd = hiddenMarkAt(px, py);
    if (hmd) { unhideMark(hmd); return; }
    const hb = boundaryAt(px, py);
    if (hb) {
      if (hb.axis === "col") autofitColumn(hb.index);
      else autofitRow(hb.index);
      return;
    }
    const hit = cellAt(px, py);
    if (hit) {
      select(hit.row, hit.col);
      startInline();
    }
  });
  wrap.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        setZoom(state.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1));
        return;
      }
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? wrap.clientHeight : 1;
      const AXIS_LOCK = 3;
      let dx = e.deltaX;
      let dy = e.deltaY;
      const ax = Math.abs(dx);
      const ay = Math.abs(dy);
      if (ay > ax * AXIS_LOCK) dx = 0;
      else if (ax > ay * AXIS_LOCK) dy = 0;
      if (e.shiftKey && dx === 0) {
        state.scrollX += dy * unit * scrollDamp;
      } else {
        state.scrollY += dy * unit * scrollDamp;
        state.scrollX += dx * unit * scrollDamp;
      }
      clampScroll();
      viewIsMoving();
      scheduleDraw();
    },
    { passive: false },
  );

  const TAP_SLOP = 8;
  const LONG_PRESS_MS = 500;
  const GLIDE_DECAY = 0.94;
  const GLIDE_MIN = 0.04;
  const GLIDE_STALE_MS = 300;
  let pan: { x: number; y: number; sx: number; sy: number; moved: boolean; lastX: number; lastY: number; lastT: number; vx: number; vy: number } | null = null;
  let pinch: { spread: number; zoom: number } | null = null;
  let pressTimer: ReturnType<typeof setTimeout> | null = null;
  let pressFired = false;
  let glide: { raf: number } | null = null;

  const cancelPress = (): void => {
    if (pressTimer !== null) { clearTimeout(pressTimer); pressTimer = null; }
  };
  const stopGlide = (): void => {
    if (glide) { cancelAnimationFrame(glide.raf); glide = null; }
  };
  const startGlide = (vx: number, vy: number): void => {
    stopGlide();
    if (Math.hypot(vx, vy) < GLIDE_MIN) return;
    let last = performance.now();
    const step = (now: number): void => {
      const dt = Math.min(32, now - last);
      last = now;
      state.scrollX -= vx * dt;
      state.scrollY -= vy * dt;
      clampScroll();
      viewIsMoving();
      scheduleDraw();
      const decay = GLIDE_DECAY ** (dt / 16);
      vx *= decay;
      vy *= decay;
      if (Math.hypot(vx, vy) < GLIDE_MIN) { glide = null; return; }
      if (glide) glide.raf = requestAnimationFrame(step);
    };
    glide = { raf: requestAnimationFrame(step) };
  };
  const spread = (touches: TouchList): number =>
    Math.hypot(
      touches[0].clientX - touches[1].clientX,
      touches[0].clientY - touches[1].clientY,
    );

  canvas.addEventListener(
    "touchstart",
    (e) => {
      if (state.editing) return;
      touchSeen = true;
      if (e.touches.length === 1) {
        const t = e.touches[0];
        stopGlide();
        const rect = canvas.getBoundingClientRect();
        const hpx = (t.clientX - rect.left) / (state.zoom || 1);
        const hpy = (t.clientY - rect.top) / (state.zoom || 1);
        if (startHandleDrag(hpx, hpy)) {
          pan = null;
          pinch = null;
          pressFired = false;
          cancelPress();
          canvas.focus();
          draw();
          e.preventDefault();
          return;
        }
        pressFired = false;
        pan = {
          x: t.clientX, y: t.clientY, sx: state.scrollX, sy: state.scrollY, moved: false,
          lastX: t.clientX, lastY: t.clientY, lastT: performance.now(), vx: 0, vy: 0,
        };
        pinch = null;
        cancelPress();
        pressTimer = setTimeout(() => {
          pressTimer = null;
          if (!pan || pan.moved) return;
          const at = { x: pan.x, y: pan.y };
          pan = null;
          pressFired = true;
          canvas.dispatchEvent(new MouseEvent("contextmenu", {
            bubbles: true, cancelable: true, clientX: at.x, clientY: at.y,
          }));
        }, LONG_PRESS_MS);
      } else if (e.touches.length === 2) {
        pan = null;
        endHandleDrag();
        cancelPress();
        stopGlide();
        pinch = { spread: spread(e.touches), zoom: state.zoom };
        e.preventDefault();
      }
    },
    { passive: false },
  );

  canvas.addEventListener(
    "touchmove",
    (e) => {
      if (pinch && e.touches.length === 2) {
        const now = spread(e.touches);
        if (pinch.spread > 0) setZoom(pinch.zoom * (now / pinch.spread));
        e.preventDefault();
        return;
      }
      if (handleDrag && e.touches.length === 1) {
        const t = e.touches[0];
        const rect = canvas.getBoundingClientRect();
        const z = state.zoom || 1;
        moveHandleDrag((t.clientX - rect.left) / z, (t.clientY - rect.top) / z);
        e.preventDefault();
        return;
      }
      if (!pan || e.touches.length !== 1) return;
      const t = e.touches[0];
      const dx = t.clientX - pan.x;
      const dy = t.clientY - pan.y;
      if (!pan.moved && Math.hypot(dx, dy) < TAP_SLOP) return;
      cancelPress();
      pan.moved = true;
      const now = performance.now();
      const dt = now - pan.lastT;
      if (dt > 0) {
        pan.vx = pan.vx * 0.7 + ((t.clientX - pan.lastX) / dt) * 0.3;
        pan.vy = pan.vy * 0.7 + ((t.clientY - pan.lastY) / dt) * 0.3;
      }
      pan.lastX = t.clientX;
      pan.lastY = t.clientY;
      pan.lastT = now;
      state.scrollX = pan.sx - dx;
      state.scrollY = pan.sy - dy;
      clampScroll();
      viewIsMoving();
      scheduleDraw();
      e.preventDefault();
    },
    { passive: false },
  );

  canvas.addEventListener(
    "touchend",
    (e) => {
      if (handleDrag) {
        endHandleDrag();
        cancelPress();
        e.preventDefault();
        return;
      }
      if (pan && pan.moved) e.preventDefault();
      if (pressFired) { e.preventDefault(); pressFired = false; }
      cancelPress();
      if (pan && pan.moved) {
        const idle = performance.now() - pan.lastT;
        const freshness = Math.max(0, 1 - idle / GLIDE_STALE_MS);
        startGlide(pan.vx * freshness, pan.vy * freshness);
      }
      pan = null;
      if (e.touches.length < 2) pinch = null;
    },
    { passive: false },
  );
  canvas.addEventListener("touchcancel", () => {
    cancelPress();
    endHandleDrag();
    pan = null;
    pinch = null;
  });

  const onGridKey = async (e: KeyboardEvent): Promise<void> => {
    if (state.editing) return;
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.key === "ArrowDown") {
      if (validationChevron) openValidationMenu();
      else openColumnPickList();
      e.preventDefault();
      return;
    }
    const mod = e.ctrlKey || e.metaKey;

    if (e.altKey && !mod && (e.key === "=" || e.key === "+")) {
      autoSum();
      e.preventDefault();
      return;
    }

    if (e.altKey && !mod && e.key === "F8") {
      if (!runRegisteredCommand("view.macros")) statusError("macros are not available here");
      e.preventDefault();
      return;
    }

    if (e.altKey && !mod && e.key === "F11") {
      runRegisteredCommand("developer.visual-basic");
      e.preventDefault();
      return;
    }

    if (e.altKey && (e.key === "PageDown" || e.key === "PageUp")) {
      const v = wrap.clientWidth / state.zoom;
      state.scrollX += (e.key === "PageDown" ? 1 : -1) * Math.max(1, v - HW);
      clampScroll();
      draw();
      e.preventDefault();
      return;
    }

    if (mod) {
      const ARROWS: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
      const arrow = ARROWS[e.key];
      if (arrow) {
        const from = e.shiftKey ? state.anchor : state.sel;
        const to = JSON.parse(wasm.session_edge(state.sheet, from.row, from.col, arrow[0], arrow[1]));
        if (e.shiftKey) extend(to.row, to.col); else select(to.row, to.col);
        e.preventDefault(); return;
      }
      if (e.key === "PageDown") { const n = JSON.parse(wasm.session_sheet_names()).length; if (state.sheet < n - 1) switchSheet(state.sheet + 1); e.preventDefault(); return; }
      if (e.key === "PageUp") { if (state.sheet > 0) switchSheet(state.sheet - 1); e.preventDefault(); return; }
      const k = e.key.toLowerCase();
      if (k === "t") { tableDialog(); e.preventDefault(); return; }
      if (k === "`") { setViewOption("formulas"); e.preventDefault(); return; }
      if (k === "p") {
        e.preventDefault();
        printSheet();
        return;
      }
      if (k === "home") {
        if (e.shiftKey) extend(0, 0); else select(0, 0);
        e.preventDefault(); return;
      }
      if (k === "end") {
        const b = usedBounds();
        if (e.shiftKey) extend(b.rows - 1, b.cols - 1); else select(b.rows - 1, b.cols - 1);
        e.preventDefault(); return;
      }
      if (k === "d" && !e.shiftKey) { fillWithin("down"); e.preventDefault(); return; }
      if (k === "r" && !e.shiftKey) { fillWithin("right"); e.preventDefault(); return; }
      if (e.shiftKey) {
        const NUMFMT: Record<string, string> = {
          "~": "General", "`": "General",
          "!": "#,##0.00", "1": "#,##0.00",
          "$": "$#,##0.00", "4": "$#,##0.00",
          "%": "0%", "5": "0%",
          "^": "0.00E+00", "6": "0.00E+00",
          "#": "d-mmm-yy", "3": "d-mmm-yy",
          "@": "h:mm AM/PM", "2": "h:mm AM/PM",
        };
        const code = NUMFMT[e.key] || NUMFMT[k];
        if (code) { setNumberFormat(code); e.preventDefault(); return; }
      }
      if (k === "0" && e.altKey) { setZoom(1); e.preventDefault(); return; }
      if (k === "9" && !e.shiftKey) {
        const r = effectiveRange();
        tryEdit(() => wasm.session_hide_rows(state.sheet, r.r0, r.r1));
        e.preventDefault(); return;
      }
      if (k === "0" && !e.shiftKey) {
        const r = effectiveRange();
        tryEdit(() => wasm.session_hide_cols(state.sheet, r.c0, r.c1));
        e.preventDefault(); return;
      }
      if (k === "k") { hyperlinkDialog(); e.preventDefault(); return; }
      if (e.key === ";" || e.key === ":") {
        const now = hostNow();
        const h12 = now.getHours() % 12 || 12;
        const text = e.shiftKey
          ? `${h12}:${String(now.getMinutes()).padStart(2, "0")} ${now.getHours() < 12 ? "AM" : "PM"}`
          : `${now.getMonth() + 1}/${now.getDate()}/${now.getFullYear()}`;
        tryEdit(() => {
          const mark = undoMark();
          wasm.session_set_cell(state.sheet, state.sel.row, state.sel.col, text);
          widenForEntry(mark, [{ r0: state.sel.row, c0: state.sel.col, r1: state.sel.row, c1: state.sel.col }]);
        });
        e.preventDefault(); return;
      }
      if (k === "1" && !e.shiftKey) { formatCellsDialog(); e.preventDefault(); return; }
      if (k === "v" && e.altKey) { pasteSpecialDialog(); e.preventDefault(); return; }
      if (k === "b") { toggleBold(); e.preventDefault(); return; }
      if (k === "i") { toggleItalic(); e.preventDefault(); return; }
      if (k === "u" && e.shiftKey) { toggleFormulaBarExpanded(); e.preventDefault(); return; }
      if (k === "u") { toggleUnderline(); e.preventDefault(); return; }
      if (e.shiftKey && k === "o") { selectCommentedCells(); e.preventDefault(); return; }
      if (e.shiftKey && (k === "7" || k === "&")) { toggleBorder(); e.preventDefault(); return; }
      if (e.shiftKey && k === "l") { toggleFilter(); e.preventDefault(); return; }
      if (e.shiftKey && (k === "e" || k === "r")) {
        setAlign(k === "e" ? "center" : "right"); e.preventDefault(); return;
      }
      if (e.key === " ") { if (e.shiftKey) ctrlA(); else selectColsSpan(); e.preventDefault(); return; }
      if (k === "a") { ctrlA(); e.preventDefault(); return; }
      if (k === "f" && e.shiftKey) { formatCellsDialog(); e.preventDefault(); return; }
      if (k === "f") { openFind(); e.preventDefault(); return; }
      if (k === "h") { openReplace(); e.preventDefault(); return; }
      if (k === "g") { goToDialog(); e.preventDefault(); return; }
      if (e.key === "F3") { openNameManager(); e.preventDefault(); return; }
      if (k === "z" && !e.shiftKey) { doUndo(); e.preventDefault(); return; }
      if (k === "y" || (k === "z" && e.shiftKey)) { doRedo(); e.preventDefault(); return; }
      if (k === "s") {
        e.preventDefault();
        await saveAs("native");
        return;
      }
      if (k === "o" || k === "n") {
        e.preventDefault();
        runCommand(k === "o" ? "file.open" : "file.new");
        return;
      }
      if (k === "c") { await doCopy(); e.preventDefault(); return; }
      if (k === "x") { await doCut(); e.preventDefault(); return; }
      if (k === "v" && e.shiftKey) { doPasteMode("values"); e.preventDefault(); return; }
      if (k === "v") { return; }
      if ((e.key === "+" || (k === "=" && e.shiftKey))) {
        if (state.selKind === "cells") insertDeleteDialog(true); else insertLines();
        e.preventDefault(); return;
      }
      if (e.key === "-" || e.key === "_") {
        if (state.selKind === "cells") insertDeleteDialog(false); else deleteLines();
        e.preventDefault(); return;
      }
      if (e.key === "Backspace") { ensureVisible(); draw(); e.preventDefault(); return; }
    }

    const move = (dr: number, dc: number): void => {
      if (e.shiftKey) {
        const to = stepFrom(state.anchor.row, state.anchor.col, dr, dc);
        extend(to.row, to.col);
      } else {
        const to = stepFrom(state.sel.row, state.sel.col, dr, dc);
        select(to.row, to.col);
      }
    };
    if (state.endMode && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const JUMPS: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
      const jump = JUMPS[e.key];
      if (jump) {
        setEndMode(false);
        const from = e.shiftKey ? state.anchor : state.sel;
        const to = JSON.parse(wasm.session_edge(state.sheet, from.row, from.col, jump[0], jump[1]));
        if (e.shiftKey) extend(to.row, to.col); else select(to.row, to.col);
        e.preventDefault();
        return;
      }
      if (e.key === "Home") {
        setEndMode(false);
        const b = usedBounds();
        const at = { r: Math.max(0, b.rows - 1), c: Math.max(0, b.cols - 1) };
        if (e.shiftKey) extend(at.r, at.c); else select(at.r, at.c);
        e.preventDefault();
        return;
      }
      if (e.key !== "End" && e.key !== "Shift") setEndMode(false);
    }
    switch (e.key) {
      case "ArrowUp": move(-1, 0); e.preventDefault(); break;
      case "ArrowDown": move(1, 0); e.preventDefault(); break;
      case "Enter": enterStep(e.shiftKey); e.preventDefault(); break;
      case "ArrowLeft": move(0, -1); e.preventDefault(); break;
      case "ArrowRight": move(0, 1); e.preventDefault(); break;
      case "Tab": tabStep(e.shiftKey); e.preventDefault(); break;
      case "Home": if (e.shiftKey) extend(state.anchor.row, 0); else select(state.sel.row, 0); e.preventDefault(); break;
      case "End": setEndMode(!state.endMode); e.preventDefault(); break;
      case "PageDown": { const p = Math.max(1, geo.rows - 1); move(p, 0); e.preventDefault(); break; }
      case "PageUp": { const p = Math.max(1, geo.rows - 1); move(-p, 0); e.preventDefault(); break; }
      case "Backspace": case "Delete":
        if (chartSel && chartSel.sheet === state.sheet) {
          const cs = chartSel;
          tryEdit(() => wasm.session_delete_chart(cs.sheet, cs.index));
          chartSel = null;
          panelChart = null;
          if (activePanel === "chart") refreshChartPanel();
          status.textContent = "chart deleted";
        } else {
          clearSelection();
        }
        e.preventDefault();
        break;
      case "F2": {
        if (e.shiftKey) editNote();
        else startInline(undefined, true);
        e.preventDefault(); break;
      }
      case "F5":
        if (e.altKey && (e.ctrlKey || e.metaKey)) refreshAllPivots();
        else if (e.altKey) refreshPivotHere();
        else goToDialog();
        e.preventDefault();
        break;
      case "F4":
        if (e.shiftKey && !e.altKey) { findStep(e.ctrlKey || e.metaKey ? -1 : 1); e.preventDefault(); }
        break;
      case "F3":
        if (e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) { insertFunctionDialog(); e.preventDefault(); }
        break;
      case "F9":
        recalculateNow();
        e.preventDefault();
        break;
      case "F11":
        if (e.shiftKey) {
          try { switchSheet(wasm.session_add_sheet()); renderTabs(); }
          catch (err) { statusError(errText(err)); }
          e.preventDefault();
        }
        break;
      case " ": if (e.shiftKey) selectRowsSpan(); else startInline(" "); e.preventDefault(); break;
      case "Escape":
        if (painter) { setPainter(null); status.textContent = "format painter off"; e.preventDefault(); }
        else if (clipMarch) { stopMarch(); e.preventDefault(); }
        else if (chartSel) { chartSel = null; draw(); e.preventDefault(); }
        break;
      default:
        if (e.key.length === 1 && !mod) { startInline(e.key); e.preventDefault(); }
    }
  };
  canvas.addEventListener("keydown", onGridKey);

  window.addEventListener("keydown", (e) => {
    if (!imeOwnsKey(e)) return;
    if (!e.composedPath().includes(mistySheetsRoot)) return;
    e.stopImmediatePropagation();
  }, { capture: true, signal: editorSignal() });
  canvas.addEventListener("pointerdown", (e) => {
    lastPointerTouch = e.pointerType === "touch" || e.pointerType === "pen";
  }, true);
  canvas.addEventListener("focus", () => { if (!state.editing) armImeHost(); });
  inline.addEventListener("blur", () => {
    if (!imeArmed) return;
    setTimeout(() => { if (imeArmed && !editSurface && activeEl() !== inline) disarmImeHost(); }, 0);
  });
  inline.addEventListener("keydown", (e) => {
    if (editSurface || !imeArmed) return;
    gridKeyEvent = e;
    if (!onGridMenuKey(e)) onGridKey(e);
  });
  inline.addEventListener("compositionstart", () => {
    if (!editSurface && imeArmed) beginEdit(inline, inline.value);
  });
  inline.addEventListener("compositionend", () => {
    setTimeout(() => { if (!editSurface && imeArmed) inline.value = ""; }, 0);
  });

  for (const surface of [inline, fInput]) {
    surface.addEventListener("input", (e) => {
      const ie = e as InputEvent;
      if (!editSurface) {
        beginEdit(surface, surface.value);
        if (!editSurface && surface === inline) {
          if (!ie.isComposing) inline.value = "";
          return;
        }
      }
      surface.classList.remove("invalid");
      pointMode = null;
      if (ie.inputType === "insertText" && !ie.isComposing) completeCellValue(surface);
      mirrorEdit();
      showAutocomplete();
      updateSignatureTip();
      updateRefSpans();
    });
    surface.addEventListener("keyup", (e) => {
      if (e.key.startsWith("Arrow") || e.key === "Home" || e.key === "End") updateSignatureTip();
    });
    surface.addEventListener("click", () => updateSignatureTip());
    surface.addEventListener("keydown", (e) => {
      if (e === gridKeyEvent) return;
      if (acState) {
        if (e.key === "ArrowDown") { acState.idx = (acState.idx + 1) % acState.matches.length; renderAutocomplete(); e.preventDefault(); return; }
        if (e.key === "ArrowUp") { acState.idx = (acState.idx - 1 + acState.matches.length) % acState.matches.length; renderAutocomplete(); e.preventDefault(); return; }
        if (e.key === "Enter" || e.key === "Tab") { acceptAutocomplete(); e.preventDefault(); return; }
        if (e.key === "Escape") { hideAutocomplete(); e.preventDefault(); return; }
      }
      if (e.key === "F2" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
        editMode = editMode === "Edit" ? "Enter" : "Edit";
        pointMode = null;
        updateCellMode();
        e.preventDefault();
        return;
      }
      const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
      if (step && editMode !== "Edit" && (pointMode || refAcceptable())) {
        if (pointStep(step[0], step[1], e.shiftKey)) { e.preventDefault(); return; }
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && !e.altKey && (e.key === "U" || e.key === "u")) {
        toggleFormulaBarExpanded();
        e.preventDefault();
        return;
      }
      if (e.key === "F4") { if (cycleAnchors()) e.preventDefault(); }
      else if (e.key === "Enter" && e.altKey) {
        e.preventDefault();
        const at = surface.selectionStart;
        surface.value = surface.value.slice(0, at) + "\n" + surface.value.slice(surface.selectionEnd);
        surface.setSelectionRange(at + 1, at + 1);
        mirrorEdit();
        if (surface === inline) positionInline();
        else keepCaretInView(surface);
        updateRefSpans();
      }
      else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { commitToSelection(surface.value); e.preventDefault(); }
      else if (e.key === "Enter") { commit(surface.value, true); e.preventDefault(); }
      else if (e.key === "Escape") { cancelEdit(); e.preventDefault(); }
      else if (
        editMode === "Enter" &&
        !surface.value.trim().startsWith("=") &&
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)
      ) {
        const DIRS: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
        const d = DIRS[e.key];
        if (!d) return;
        const move = () => select(state.sel.row + d[0], state.sel.col + d[1]);
        if (commit(surface.value, false, "user", { after: move })) move();
        e.preventDefault();
      }
      else if (e.key === "Tab") {
        const step = () => tabStep(e.shiftKey);
        if (commit(surface.value, false, "user", { after: step })) step();
        e.preventDefault();
      }
    });
  }
  fInput.addEventListener("focus", () => {
    if (!editSurface) beginEdit(fInput);
    else if (editSurface === inline) editSurface = fInput;
  });
  fInput.addEventListener("blur", (e) => {
    if (e.relatedTarget === inline || formulaRefDrag) return;
    if (editSurface === fInput) commit(fInput.value, false);
  });
  cellRef.addEventListener("focus", () => cellRef.select());
  cellRef.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { gotoName(cellRef.value); canvas.focus(); updateNameBox(); e.preventDefault(); }
    else if (e.key === "Escape") { canvas.focus(); updateNameBox(); e.preventDefault(); }
  });

  // --- Number format readout & registered toolbar combos -------------------
  const NF_NAMES = new Map([
    ["", "General"],
    ["0", "Number"], ["0.00", "Number"],
    ["#,##0", "Thousands"], ["#,##0.00", "Thousands"],
    ["0%", "Percent"], ["0.00%", "Percent"],
    ["$#,##0.00", "Currency"],
    ['_($* #,##0.00_);_($* (#,##0.00);_($* "-"??_);_(@_)', "Accounting"],
    ["yyyy-mm-dd", "Short date"], ["dddd, mmmm d, yyyy", "Long date"],
    ["h:mm:ss AM/PM", "Time"],
    ["0.00E+00", "Scientific"],
    ["@", "Text"],
  ]);
  const cellFmt = () => { try { return JSON.parse(wasm.session_cell_format(state.sheet, state.sel.row, state.sel.col)) || {}; } catch { return {}; } };
  registerCommand("toolbar.delete-sheet", { label: "Delete Sheet", run: () => { void deleteSheetWithConfirm(state.sheet); } });
  registerCommand("toolbar.undo", { label: "Undo", run: () => doUndo() });
  registerCommand("toolbar.redo", { label: "Redo", run: () => doRedo() });
  registerCommand("toolbar.bold", { label: "Bold", run: () => { toggleBold(); canvas.focus(); } });
  registerCommand("toolbar.italic", { label: "Italic", run: () => { toggleItalic(); canvas.focus(); } });
  registerCommand("toolbar.underline", { label: "Underline", run: () => { toggleUnderline(); canvas.focus(); } });
  registerCommand("toolbar.strike", { label: "Strikethrough", run: () => { toggleStrike(); canvas.focus(); } });
  registerCommand("toolbar.size-up", { label: "Increase Font Size", run: () => { stepFontSize(1); canvas.focus(); } });
  registerCommand("toolbar.size-down", { label: "Decrease Font Size", run: () => { stepFontSize(-1); canvas.focus(); } });
  registerCommand("toolbar.indent-more", { label: "Increase Indent", run: () => { setIndent(1); canvas.focus(); } });
  registerCommand("toolbar.indent-less", { label: "Decrease Indent", run: () => { setIndent(-1); canvas.focus(); } });
  registerCommand("toolbar.painter", { label: "Format Painter", run: () => { painter ? setPainter(null) : armPainter(false); canvas.focus(); } });
  registerCommand("toolbar.filter", { label: "Filter", run: () => { toggleFilter(); canvas.focus(); } });
  registerCommand("toolbar.currency", { label: "Currency Format", run: () => { setNumberFormat("$#,##0.00"); canvas.focus(); } });
  registerCommand("toolbar.percent", { label: "Percent Format", run: () => { setNumberFormat(cellFmt().nf === "0%" ? "" : "0%"); canvas.focus(); } });
  registerCommand("toolbar.comma", { label: "Comma Style", run: () => { setNumberFormat(cellFmt().nf === "#,##0.00" ? "" : "#,##0.00"); canvas.focus(); } });
  registerCommand("toolbar.inc-dec", { label: "Increase Decimal", run: () => { adjustDecimals(1); canvas.focus(); } });
  registerCommand("toolbar.dec-dec", { label: "Decrease Decimal", run: () => { adjustDecimals(-1); canvas.focus(); } });
  registerCommand("toolbar.font", {
    label: "Font", combo: true,
    values: () => fontFamilies().map((f) => ({ v: f.n, label: f.n, font: fontStack(f.n) })),
    current: () => cellFmt().fn || "",
    run: (v) => { if (v !== undefined) setFontName(String(v).trim()); },
  });
  registerCommand("toolbar.size", {
    label: "Font Size", combo: true,
    values: () => SIZE_LADDER.map((n) => ({ v: String(n), label: String(n) })),
    current: () => String(cellFmt().fs ?? ""),
    run: (v) => {
      if (v === undefined) return;
      const raw = parseFloat(String(v));
      setFontSize(Number.isFinite(raw) && raw > 0 ? Math.min(409, Math.max(1, raw)) : 0);
    },
  });
  registerCommand("toolbar.numfmt", {
    label: "Number Format", combo: true, readOnly: true,
    values: () => [
      ["", "General"], ["0.00", "Number"], ["$#,##0.00", "Currency"],
      ['_($* #,##0.00_);_($* (#,##0.00);_($* "-"??_);_(@_)', "Accounting"],
      ["yyyy-mm-dd", "Short Date"], ["dddd, mmmm d, yyyy", "Long Date"], ["h:mm:ss AM/PM", "Time"],
      ["0.00%", "Percentage"], ["0.00E+00", "Scientific"], ["@", "Text"],
      ["__more__", "More Number Formats…"],
    ].map(([v, label]) => ({ v, label })),
    current: () => NF_NAMES.get(cellFmt().nf || "") ?? "Custom",
    run: (v) => {
      if (v === undefined) return;
      const code = String(v);
      if (code === "__more__") formatCellsDialog(); else setNumberFormat(code);
    },
  });

  let nfSeen: string | null = null;
  updateNumberFormatReadout = function updateNumberFormatReadout() {
    if (!wasm) return;
    const key = `${state.sheet}:${state.sel.row}:${state.sel.col}`;
    let nf = "";
    try { nf = JSON.parse(wasm.session_cell_format(state.sheet, state.sel.row, state.sel.col)).nf || ""; }
    catch { return; }
    const seen = `${key}|${nf}`;
    if (seen === nfSeen) return;
    nfSeen = seen;
    const name = NF_NAMES.get(nf) ?? "Custom";
    const ctxChart = Boolean(chartSel);
    const ctxPivot = Boolean(pivotAt(state.sel.row, state.sel.col));
    const ctxTable = Boolean(currentTable());
    setSheetsUi((s) => ({
      fmt: { ...s.fmt, numfmt: nf, numfmtLabel: name },
      contextual: { chart: ctxChart, pivot: ctxPivot, table: ctxTable },
    }));
  };

  try {
    const offered = JSON.parse(wasm.openable_extensions()) as string[];
    const openInput = surfaceOf().fileInput;
    if (offered.length && openInput) openInput.accept = offered.join(",");
  } catch {}

  // Publish document name & dirty state to Zustand chromeSlice.
  {
    let lastName: string | null | undefined, lastDirty: boolean | undefined, lastEdits = -1, first = true;
    const publish = () => {
      const name = documentName();
      const dirty = isDirty();
      const edits = wasm ? wasm.session_edits_applied() : 0;
      if (!first && dirty && edits !== lastEdits) {
        sheetsHost()?.changed?.();
      }
      lastEdits = edits;
      if (!first && name === lastName && dirty === lastDirty) return;
      first = false;
      lastName = name;
      lastDirty = dirty;
      const displayName = name || "Untitled workbook";
      const displayState = dirty ? "Unsaved changes" : "Saved";
      const scope = maybeCurrentScope();
      if (scope) chromeSlice.set(scope, { docName: displayName, docState: displayState });
    };
    publish();
    const publishTimer = setInterval(publish, 250);
    editorSignal().addEventListener("abort", () => clearInterval(publishTimer), { once: true });
  }

  window.addEventListener("keydown", (e) => {
    if (e.key === "Tab" || e.key.startsWith("Arrow")) mistySheetsThemeHost.dataset.kbnav = "1";
    const isMod = e.metaKey || e.ctrlKey;
    if ((isMod && e.shiftKey && e.key.toLowerCase() === "p") || (e.altKey && !isMod && e.key.toLowerCase() === "q")) {
      e.preventDefault();
      setSheetsUi((s) => ({ commandPaletteOpen: !s.commandPaletteOpen }));
    }
  }, { capture: true, signal: editorSignal() });
  window.addEventListener("mousedown", () => { delete mistySheetsThemeHost.dataset.kbnav; }, { capture: true, signal: editorSignal() });

  buildMenuBar();

  window.addEventListener("resize", () => { invalidateTrackSize(); resize(); }, { signal: editorSignal() });
  window.visualViewport?.addEventListener("resize", keepEditVisible, { signal: editorSignal() });

  function buildMenuBar(): void {
    const rng = () => effectiveRange();
    const fmtHas = (k: string): boolean => {
      try { return !!JSON.parse(wasm.session_cell_format(state.sheet, state.sel.row, state.sel.col))[k]; }
      catch { return false; }
    };
    const gridOn = (): boolean => { try { return !wasm.session_gridlines_hidden(state.sheet); } catch { return true; } };
    const viewOn = (k: "formulas" | "zeros"): boolean => { try { return !!viewOptions()[k]; } catch { return false; } };
    const cellProt = (k: string): boolean => {
      try {
        return !!JSON.parse(wasm.session_cell_protection(state.sheet, state.sel.row, state.sel.col))[k];
      } catch { return false; }
    };
    const curFmt = (key: string): string => {
      try { return JSON.parse(wasm.session_cell_format(state.sheet, state.sel.row, state.sel.col))[key] || ""; }
      catch { return ""; }
    };
    const nfIs = (code: string) => () => curFmt("nf") === code;
    const alIs = (token: string) => () => curFmt("al") === token;
    const vaIs = (token: string) => () => curFmt("va") === token;
    const vtIs = (token: string) => () => curFmt("vt") === token;
    const headersOn = (): boolean => { try { return !wasm.session_headers_hidden(state.sheet); } catch { return true; } };
    const clearContents = () => clearSelection();
    const nf = (code: string) => () => setNumberFormat(code);

    const showShortcuts = () => setSheetsUi({ modal: { kind: "shortcuts" } });
    const showAbout = () => {
      let engine = "";
      try { engine = wasm ? String(wasm.version()) : ""; } catch {}
      setSheetsUi({ modal: { kind: "about", version: engine } });
    };

    type MenuActionTuple = [string, (() => unknown) | null, (string | null)?, (() => boolean)?];
    type MenuEntry = "sep" | { sub: string; items: MenuEntry[] } | MenuActionTuple;
    const MENUS: [string, MenuEntry[]][] = [
      ["File", [
        ["New", async () => {
          if (isDirty() && !(await confirmModal(
            "Start a new workbook?",
            "This workbook has changes that have not been downloaded. Starting a new one discards them, and undo will not bring them back.",
            "Discard and start new",
          ))) return;
          stopMarch(); wasm.session_new(); newDocument(); imageCache.clear(); state.sheet = 0; seed(); renderTabs();
        }],
        ["Open…", () => surfaceOf().fileInput?.click()],
        { sub: "Download", items: downloadItems() },
        "sep",
        ["Page setup…", () => openPanel("page")],
        ["Page break here", () => {
          const r = effectiveRange();
          const rowAt = state.selKind === "cols" ? 0xffffffff : r.r0;
          const colAt = state.selKind === "rows" ? 0xffffffff : r.c0;
          tryEdit(() => wasm.session_toggle_page_break(state.sheet, rowAt, colAt));
        }],
        ["Print…", () => printSheet(), "Ctrl+P"],
        ["Export as PDF…", () => exportPdf()],
        "sep",
        ["Properties…", () => documentPropertiesDialog()],
        ["Version history…", () => openPanel("history")],
      ]],
      ["Edit", [
        ["Undo", doUndo, "Ctrl+Z"],
        ["Redo", doRedo, "Ctrl+Shift+Z"],
        "sep",
        ["Cut", doCut, "Ctrl+X"],
        ["Copy", doCopy, "Ctrl+C"],
        ["Paste", doPaste, "Ctrl+V"],
        "sep",
        ["Find & replace…", openFind, "Ctrl+F"],
        ["Go To…", () => goToDialog(), "Ctrl+G"],
        ["Go To Special…", () => goToSpecialDialog()],
        ["Select all", selectAll, "Ctrl+A"],
        "sep",
        { sub: "Clear", items: [
          ["Values", clearContents],
          ["Formatting", clearFormats],
          ["All", clearAll],
        ] },
        { sub: "Fill", items: [
          ["Fill down", () => fillWithin("down"), "Ctrl+D"],
          ["Fill right", () => fillWithin("right"), "Ctrl+R"],
          "sep",
          ["Fill series", () => fillSelection("series")],
          ["Growth series", () => fillSelection("growth")],
          ["Copy cells", () => fillSelection("copy")],
          ["Formatting only", () => fillSelection("formats")],
          ["Without formatting", () => fillSelection("values")],
        ] },
      ]],
      ["View", [
        { sub: "Freeze", items: [
          ["Up to selection", () => setFreeze("sel")],
          ["Top row", () => setFreeze("row")],
          ["First column", () => setFreeze("col")],
          ["Unfreeze", () => setFreeze("none")],
        ] },
        ["Gridlines", () => {
          try { wasm.session_set_gridlines_hidden(state.sheet, gridOn()); }
          catch (err) { statusError(errText(err)); }
          draw();
        }, null, gridOn],
        ["Cell markings", () => {
          try { wasm.session_set_headers_hidden(state.sheet, headersOn()); }
          catch (err) { statusError(errText(err)); }
          resize();
        }, null, headersOn],
        ["Formulas instead of results", () => setViewOption("formulas"), "Ctrl+`", () => viewOn("formulas")],
        ["Zero values", () => setViewOption("zeros"), null, () => viewOn("zeros")],
        { sub: "Theme", items: [
          ["Auto", () => applyTheme("auto"), null, () => currentTheme() === "auto"],
          ["Light", () => applyTheme("light"), null, () => currentTheme() === "light"],
          ["Dark", () => applyTheme("dark"), null, () => currentTheme() === "dark"],
        ] },
        { sub: "Zoom", items: [
          ["50%", () => setZoom(0.5), null, () => state.zoom === 0.5],
          ["75%", () => setZoom(0.75), null, () => state.zoom === 0.75],
          ["100%", () => setZoom(1), "Ctrl+Alt+0", () => state.zoom === 1],
          ["150%", () => setZoom(1.5), null, () => state.zoom === 1.5],
          ["200%", () => setZoom(2), null, () => state.zoom === 2],
        ] },
        "sep",
        ["Settings…", () => openSettings()],
      ]],
      ["Insert", [
        ["Rows above", () => tryEdit(() => { const r = rng(); wasm.session_insert_rows(state.sheet, r.r0, r.r1 - r.r0 + 1); })],
        ["Rows below", () => tryEdit(() => { const r = rng(); wasm.session_insert_rows(state.sheet, r.r1 + 1, r.r1 - r.r0 + 1); })],
        ["Columns left", () => tryEdit(() => { const r = rng(); wasm.session_insert_columns(state.sheet, r.c0, r.c1 - r.c0 + 1); })],
        ["Columns right", () => tryEdit(() => { const r = rng(); wasm.session_insert_columns(state.sheet, r.c1 + 1, r.c1 - r.c0 + 1); })],
        "sep",
        ["Delete rows", () => tryEdit(() => { const r = rng(); wasm.session_delete_rows(state.sheet, r.r0, r.r1 - r.r0 + 1); })],
        ["Delete columns", () => tryEdit(() => { const r = rng(); wasm.session_delete_columns(state.sheet, r.c0, r.c1 - r.c0 + 1); })],
        "sep",
        ["Comment", () => openCommentsPane()],
        ["Note", () => editNote()],
        "sep",
        ["Table…", () => tableDialog(), "Ctrl+T"],
        ["PivotTable…", () => pivotDialog()],
        { sub: "Chart", items: CHART_KINDS.map(([kind, label]) => [label, () => chartDialog(kind)]) },
        ["Hyperlink…", () => hyperlinkDialog(), "Ctrl+K"],
        ["Function…", () => insertFunctionDialog()],
      ]],
      ["Format", [
        ["Format cells…", () => formatCellsDialog(), "Ctrl+1"],
        "sep",
        ["Bold", () => { toggleBold(); canvas.focus(); }, "Ctrl+B", () => fmtHas("b")],
        ["Italic", () => { toggleItalic(); canvas.focus(); }, "Ctrl+I", () => fmtHas("i")],
        ["Underline", () => { toggleUnderline(); canvas.focus(); }, "Ctrl+U", () => fmtHas("u")],
        ["Strikethrough", () => { toggleStrike(); canvas.focus(); }, null, () => fmtHas("st")],
        ["Superscript", () => setVertAlign("superscript"), null, vtIs("superscript")],
        ["Subscript", () => setVertAlign("subscript"), null, vtIs("subscript")],
        "sep",
        { sub: "Protection", items: [
          ["Locked", () => setCellProtection("locked"), null, () => cellProt("locked")],
          ["Hide formula", () => setCellProtection("hidden"), null, () => cellProt("hidden")],
          "sep",
          ["Protect this sheet", () => protectSheetCommand(), null, sheetProtectedNow],
        ] },
        ["Cell styles…", () => cellStyleGallery()],
        ["Conditional formatting rules…", () => manageCfRules()],
        { sub: "Trace", items: [
          ["Trace precedents", () => toggleTrace("prec")],
          ["Trace dependents", () => toggleTrace("dep")],
          ["Clear trace arrows", () => clearTrace()],
        ] },
        { sub: "Alignment", items: [
          ["Left", () => setAlign("left"), null, alIs("left")],
          ["Center", () => setAlign("center"), null, alIs("center")],
          ["Right", () => setAlign("right"), null, alIs("right")],
          ["Fill (repeat text)", () => setAlign("fill")],
          ["Justify", () => setAlign("justify")],
          ["Center across selection", () => setAlign("centerContinuous")],
          ["Distributed", () => setAlign("distributed")],
          ["Clear (General)", () => setAlign("")],
          "sep",
          ["Top", () => setValign("top"), null, vaIs("t")],
          ["Middle", () => setValign("middle"), null, vaIs("m")],
          ["Bottom", () => setValign("bottom"), null, vaIs("b")],
          ["Justify (vertical)", () => setValign("justify")],
          ["Distributed (vertical)", () => setValign("distributed")],
        ] },
        { sub: "Text overflow", items: [
          ["Overflow", () => setTextOverflow("overflow"), null, () => !fmtHas("w") && !fmtHas("cl")],
          ["Wrap", () => setTextOverflow("wrap"), null, () => fmtHas("w")],
          ["Clip", () => setTextOverflow("clip"), null, () => fmtHas("cl")],
        ] },
        ["Merge cells", () => mergeVariant("all")],
        "sep",
        { sub: "Number", items: [
          ["Automatic", nf(""), null, nfIs("")],
          ["Number (0.00)", nf("0.00"), null, nfIs("0.00")],
          ["Thousands (#,##0)", nf("#,##0"), null, nfIs("#,##0")],
          ["Percent (0%)", nf("0%"), null, nfIs("0%")],
          ["Currency", nf("$#,##0.00"), null, nfIs("$#,##0.00")],
          ["Short date", nf("yyyy-mm-dd"), null, nfIs("yyyy-mm-dd")],
          ["Time", nf("h:mm:ss AM/PM"), null, nfIs("h:mm:ss AM/PM")],
          ["Scientific", nf("0.00E+00"), null, nfIs("0.00E+00")],
          ["Text", nf("@"), null, nfIs("@")],
        ] },
        ["Custom number format…", () => customFormatDialog()],
        ["Conditional formatting…", () => togglePanel("cf")],
        "sep",
        ["Clear formatting", clearFormats],
      ]],
      ["Data", [
        { sub: "Sort range", items: [
          ["A → Z", () => sortRange(false)],
          ["Z → A", () => sortRange(true)],
          ["Custom sort…", () => sortDialog()],
        ] },
        ["Remove duplicates…", () => removeDuplicates()],
        ["Text to columns…", () => textToColumnsDialog()],
        ["Convert text to numbers", () => convertTextToNumbers()],
        ["Filter", () => toggleFilter()],
        ["Clear all filters", () => { if (!filterInfo) { status.textContent = "no filter"; return; } tryEdit(() => wasm.session_clear_filter_rules(state.sheet)); afterFilterChange(); }],
        ["Clear my view", () => clearMyView()],
        ["Column stats…", () => openPanel("stats")],
        ["Data validation…", () => togglePanel("dv")],
        ["Goal Seek…", () => goalSeekDialog()],
        "sep",
        ["PivotTable fields…", () => pivotDialog()],
        ["Refresh pivot", () => refreshPivotHere(), "Alt+F5"],
        ["Refresh all pivots", () => refreshAllPivots(), "Ctrl+Alt+F5"],
        "sep",
        ["Hide rows", () => tryEdit(() => { const r = rng(); wasm.session_hide_rows(state.sheet, r.r0, r.r1); })],
        ["Hide columns", () => tryEdit(() => { const r = rng(); wasm.session_hide_cols(state.sheet, r.c0, r.c1); })],
        { sub: "Group", items: [
          ["Group rows", () => tryEdit(() => { const r = effectiveRange(); wasm.session_group(state.sheet, r.r0, r.r1, false); })],
          ["Group columns", () => tryEdit(() => { const r = effectiveRange(); wasm.session_group(state.sheet, r.c0, r.c1, true); })],
          ["Ungroup rows", () => tryEdit(() => { const r = effectiveRange(); wasm.session_ungroup(state.sheet, r.r0, r.r1, false); })],
          ["Ungroup columns", () => tryEdit(() => { const r = effectiveRange(); wasm.session_ungroup(state.sheet, r.c0, r.c1, true); })],
          "sep",
          ["Expand all", () => tryEdit(() => { wasm.session_show_outline_level(state.sheet, 7, false); wasm.session_show_outline_level(state.sheet, 7, true); })],
          ["Collapse all", () => tryEdit(() => { wasm.session_show_outline_level(state.sheet, 0, false); wasm.session_show_outline_level(state.sheet, 0, true); })],
          ["Show level 1", () => tryEdit(() => wasm.session_show_outline_level(state.sheet, 1, false))],
          ["Show level 2", () => tryEdit(() => wasm.session_show_outline_level(state.sheet, 2, false))],
        ] },
        "sep",
        ["Unhide rows/columns in selection", () => tryEdit(() => { const r = rng(); wasm.session_unhide_rows(state.sheet, r.r0, r.r1); wasm.session_unhide_cols(state.sheet, r.c0, r.c1); })],
        ["Unhide all rows and columns", () => { const b = usedBounds(); tryEdit(() => { wasm.session_unhide_rows(state.sheet, 0, Math.max(b.rows, 1) + 1000); wasm.session_unhide_cols(state.sheet, 0, Math.max(b.cols, 1) + 1000); }); status.textContent = "all rows and columns shown"; }],
      ]],
      ["Tools", [
        ["Settings…", () => openSettings()],
        ["Name manager…", () => openNameManager(), "Ctrl+F3"],
        "sep",
        { sub: "Calculation", items: [
          ["Automatic", () => setCalculationMode("auto"), null, () => calcMode() === "auto"],
          ["Manual", () => setCalculationMode("manual"), null, () => calcMode() === "manual"],
          "sep",
          ["Calculate now", () => recalculateNow(), "F9"],
        ] },
      ]],
      ["Help", [
        ["Keyboard shortcuts", showShortcuts],
        ["About Sheets", showAbout],
      ]],
    ];

    const runAction = (action: (() => unknown) | null | undefined) => {
      try { action && action(); } catch (err) { statusError(errText(err)); }
      bumpSheetsSync();
    };

    const registerAndConvert = (items: MenuEntry[], path: string): OfficeMenuItemSpec[] => {
      const out: OfficeMenuItemSpec[] = [];
      for (const it of items) {
        if (it === "sep") {
          out.push({ kind: "separator" });
          continue;
        }
        if (!Array.isArray(it)) {
          const id = commandId(path, it.sub);
          const children = registerAndConvert(it.items, id);
          out.push({ kind: "item", id, label: t(`command.${id}`, it.sub), children });
          continue;
        }
        const [label, action, key, check] = it;
        const id = commandId(path, label);
        const translated = t(`command.${id}`, label);
        registerCommand(id, {
          label: translated,
          run: () => runAction(action),
          hidden: () => readOnly() && !isReadOnlySafe(id),
        });
        out.push({
          kind: "item",
          id,
          label: translated,
          shortcut: key ?? undefined,
          checked: check ? Boolean(check()) : undefined,
          onSelect: () => runAction(action),
        });
      }
      return out;
    };

    const buildMenusNow = (): OfficeMenuSection[] =>
      MENUS.map(([name, items]) => {
        const id = commandId("", name);
        return {
          id,
          label: t(`command.${id}`, name),
          items: registerAndConvert(items, id),
        };
      });

    rebuildMenusFn = buildMenusNow;
    setSheetsUi({ menus: buildMenusNow() });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && activePanel && !state.editing && !getSheetsUi()?.contextMenu) {
      closePanel();
    }
  }, { signal: editorSignal() });
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { readColors(); draw(); }, { signal: editorSignal() });

  wireSettings();
}

let rebuildMenusFn: (() => OfficeMenuSection[]) | null = null;
export function getLiveSheetsMenus(): OfficeMenuSection[] {
  return rebuildMenusFn ? rebuildMenusFn() : (getSheetsUi()?.menus ?? []);
}

export function openSettings(): void {
  setSheetsUi({ settingsOpen: true });
}

export function setScrollSpeed(v: number, persist = true): void {
  scrollDamp = v;
  setSheetsUi({ scrollSpeed: v });
  if (persist) {
    try { localStorage.setItem("misty-sheets-scroll", String(v)); } catch {}
  }
}

export async function openFileFromInput(file: File): Promise<boolean> {
  status.textContent = `opening ${file.name}…`;
  await new Promise((r) => setTimeout(r, 0));
  if (isDirty() && !(await confirmModal(
    "Open another workbook?",
    "This workbook has changes that have not been downloaded. Opening another discards them, and undo will not bring them back.",
    "Discard and open",
  ))) {
    status.textContent = "";
    return false;
  }
  const ok = await openBytesAsync(new Uint8Array(await file.arrayBuffer()), file.name);
  if (ok) markSaved();
  return ok;
}

export function commitDocRename(name: string): void {
  setDocumentName(name);
  const displayName = documentName() || "Untitled workbook";
  const scope = maybeCurrentScope();
  if (scope) chromeSlice.set(scope, { docName: displayName });
  canvas?.focus();
}

function wireSettings(): void {
  applyTheme(localStorage.getItem("misty-sheets-theme") || "auto");
  const savedScroll = parseFloat(localStorage.getItem("misty-sheets-scroll") ?? "");
  setScrollSpeed(Number.isFinite(savedScroll) ? savedScroll : DEFAULT_SCROLL_DAMP, false);
}

function bindElements(): void {
  const s = surfaceOf();
  canvas = s.grid!;
  wrap = s.gridWrap!;
  inline = s.inlineEdit!;
  inline.addEventListener("input", () => { if (editSurface === inline) positionInline(); });
  vscroll = s.vscroll!;
  vthumb = s.vthumb!;
  hscroll = s.hscroll!;
  hthumb = s.hthumb!;
  fInput = s.formulaInput!;
  fxSizer = initFormulaBarSizer({
    bar: s.formulaBar!,
    input: fInput,
    workArea: wrap.parentElement,
    onResize: () => {
      resize();
      if (editSurface !== fInput) return;
      paintRefTokens();
      updateSignatureTip();
      if (acState) renderAutocomplete();
    },
  });
  cellRef = s.cellRef!;
  liveEl = s.gridLive!;
  a11yEl = s.gridA11y!;
  tabsEl = s.sheetTabs!;
  ctx = canvas.getContext("2d")!;
}

async function main() {
  bindElements();
  window.addEventListener("beforeunload", (e) => {
    if (!isDirty()) return;
    e.preventDefault();
    e.returnValue = "";
  }, { signal: editorSignal() });
  initPaintFontListener();
  initCommandPolicy();
  initDialogs();
  wasm = wasmModule;
  await warmSheetsEngine();

  try {
    wasm.set_cjk_default_region(navigator.language || "");
  } catch {}

  COL_W = wasm.default_col_px();
  ROW_H = wasm.default_row_px();
  readColors();
  wasm.session_new();
  syncClock(true);
  wireEvents();
  for (const node of qsa("[id^='tb-']")) {
    if (!node.dataset.mistySheetsCommand) node.dataset.mistySheetsCommand = `toolbar.${node.id.slice(3)}`;
  }
  for (const node of qsa("[title], [data-tip]")) {
    if (!node.dataset.mistySheetsTip) node.dataset.mistySheetsTip = node.dataset.tip || node.title;
  }
  relabel();
  registerShellCommands();
  const host = sheetsHost();
  if (host) {
    if (host.document && host.document.bytes.byteLength > 0) {
      openBytes(host.document.bytes, host.document.name);
    } else if (host.document?.name) {
      setDocumentName(host.document.name);
    }
    host.bindSave?.(() => {
      if (!wasm || !host.save) return;
      const ext = wasm.session_format() || "xlsx";
      const bytes = wasm.session_save_native ? wasm.session_save_native() : wasm.session_save();
      const mimeType = wasm.session_format_content_type ? wasm.session_format_content_type() : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
      const name = documentName() || host.document?.name || `workbook.${ext}`;
      void Promise.resolve(host.save({ bytes, name, mimeType, format: ext })).then(() => {
        markSaved();
      });
    });
    host.bindRemoteBytes?.((bytes: Uint8Array) => {
      if (!wasm || !bytes.byteLength) return;
      const prevSheet = state.sheet;
      const prevAnchor = { ...state.anchor };
      const prevScrollX = state.scrollX;
      const prevScrollY = state.scrollY;
      openBytes(bytes, documentName() || host.document?.name || "workbook.xlsx");
      let count = 1;
      try { count = (JSON.parse(wasm.session_sheet_names()) as string[]).length; } catch {}
      if (prevSheet > 0 && prevSheet < count) {
        state.sheet = prevSheet;
      }
      state.anchor = prevAnchor;
      state.scrollX = prevScrollX;
      state.scrollY = prevScrollY;
      renderTabs();
      draw();
    });
  }
  renderTabs();
  resize();
  wireZoom();
  wireStatusBar();
  if (readOnly()) setReadOnly(true);
  else applyCommandRules();

  const syncGrid = () => {
    if (!hasSheetsRoot()) return;
    const gridWrap = qs<HTMLElement>(".grid-wrap");
    const gridCanvas = gridWrap?.querySelector("canvas");
    if (!gridWrap || !gridCanvas) return;
    const boxH = Math.round(gridWrap.getBoundingClientRect().height);
    const boxW = Math.round(gridWrap.getBoundingClientRect().width);
    const drawnH = Math.round(gridCanvas.getBoundingClientRect().height);
    const drawnW = Math.round(gridCanvas.getBoundingClientRect().width);
    if ((boxH === 0 && boxW === 0) || (boxH === drawnH && boxW === drawnW)) return;
    resize();
  };
  const gridWrapEl = qs<HTMLElement>(".grid-wrap");
  if (gridWrapEl && typeof ResizeObserver !== "undefined") {
    const ro = new ResizeObserver(() => syncGrid());
    ro.observe(gridWrapEl);
    editorSignal().addEventListener("abort", () => ro.disconnect(), { once: true });
  }
  await startRibbon({
    root: htmlEl(),
    host: htmlEl(),
    editor: {
      currentTheme,
      on: (event, listener) => on(event, listener),
    },
  });
  requestAnimationFrame(syncGrid);
  const settle1 = setTimeout(syncGrid, 150);
  const settle2 = setTimeout(syncGrid, 500);
  editorSignal().addEventListener("abort", () => {
    clearTimeout(settle1);
    clearTimeout(settle2);
  }, { once: true });
  status.textContent = "";
  status.dataset.engine = wasm.version();

  const isTopLevel = (() => {
    try {
      return window.top === window;
    } catch {
      return false;
    }
  })();
  if (isTopLevel && (!document.activeElement || document.activeElement === document.body)) {
    canvas.focus({ preventScroll: true });
  }

  syncVolatileClock();
}

export async function bootCoreEditor(root: SheetsRoot, host: SheetsHost): Promise<void> {
  mistySheetsRoot = root.html;
  mistySheetsOverlayHost = root.body;
  mistySheetsThemeHost = root.html;
  setSheetsHost(host);
  return main();
}

export function stopCoreEditor(): void {
  stopRibbon();
  stopMarch();
  try { closePanel(); } catch {}
}

export {
  CHART_KINDS,
  LEGEND_POSITIONS,
  commentAuthor,
  commentStamp,
  doRedo,
  doUndo,
  fontFamilies,
  fontStack,
  moveTab,
  refAcceptable,
  relativeTime,
  setCommentAuthor,
  toggleFilter,
};

