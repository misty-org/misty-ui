// SPDX-License-Identifier: Apache-2.0

import {
  AUTOSCROLL_EDGE,
  COL_W,
  FREEZE_GRAB,
  FREEZE_HANDLE,
  HH,
  HW,
  MIN_LINE,
  RESIZE_GRAB,
  ROW_H,
  canvas,
  colWAt,
  colXAt,
  ctx,
  dragPos,
  draw,
  emuToPx,
  filterButtons,
  firstBodyCol,
  firstBodyRow,
  firstDrawnCol,
  firstDrawnRow,
  fscreenXEnd,
  fscreenYEnd,
  geo,
  growthBefore,
  growthPrefix,
  growthRows,
  growthTotal,
  hiddenColMarks,
  hiddenRowMarks,
  invalidateGrowth,
  invalidateTrackSize,
  navBlock,
  outlineToggles,
  rowHAt,
  rowYAt,
  scrollMeta,
  sheetMerges,
  state,
  status,
  syncGrowth,
  tryEdit,
  wasm,
  wrap,
} from "./editor.core";

export interface AnchoredObject {
  r0: number;
  c0: number;
  r1: number;
  c1: number;
  fx?: number;
  fy?: number;
  tx?: number;
  ty?: number;
}

export interface PixelRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CellRange {
  r0: number;
  c0: number;
  r1: number;
  c1: number;
}

export interface ViewportSize {
  w: number;
  h: number;
}

export interface UsedBounds {
  rows: number;
  cols: number;
}

export interface HiddenColMark {
  from: number;
  to: number;
  x: number;
}

export interface HiddenRowMark {
  from: number;
  to: number;
  y: number;
}

export interface HiddenMark {
  from: number;
  to: number;
  x?: number;
  y?: number;
}

export interface HiddenMarkHit {
  axis: "col" | "row";
  mark: HiddenMark;
}

export interface FontSizeItem {
  fs?: number;
}

export function anchoredRect(o: AnchoredObject): PixelRect {
  const x0 = fscreenX(o.c0) + emuToPx(o.fx || 0);
  const y0 = fscreenY(o.r0) + emuToPx(o.fy || 0);
  const x1 = fscreenXEnd(o.c1) + emuToPx(o.tx || 0);
  const y1 = fscreenYEnd(o.r1) + emuToPx(o.ty || 0);
  return { x: x0, y: y0, w: Math.max(8, x1 - x0), h: Math.max(8, y1 - y0) };
}

export function selRect(): CellRange {
  if (navBlock) return { ...navBlock };
  return {
    r0: Math.min(state.anchor.row, state.sel.row),
    c0: Math.min(state.anchor.col, state.sel.col),
    r1: Math.max(state.anchor.row, state.sel.row),
    c1: Math.max(state.anchor.col, state.sel.col),
  };
}

export function colWidthOf(col: number): number {
  const idx = geo.colOf?.get(col);
  const drawn = idx !== undefined ? geo.colW[idx] : undefined;
  if (drawn !== undefined && drawn > 0) return drawn;
  try {
    const px = JSON.parse(wasm.session_col_px(state.sheet, col, 1)) as number[];
    return px[0] ?? COL_W;
  } catch { return COL_W; }
}

export function rowOffsetPx(row: number): number {
  return wasm.session_row_offset_px(state.sheet, row) + growthBefore(row);
}

export function rowAtPx(px: number): number {
  syncGrowth();
  const want = Math.max(0, Math.round(px));
  if (!growthTotal) return wasm.session_row_at_px(state.sheet, want);

  const n = growthRows.length;
  let lo = 0, hi = n;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    const top = wasm.session_row_offset_px(state.sheet, growthRows[mid]) + growthPrefix[mid];
    if (top <= want) lo = mid + 1; else hi = mid;
  }
  const answer = wasm.session_row_at_px(
    state.sheet,
    Math.max(0, want - growthPrefix[lo]),
  );
  const floor = lo > 0 ? growthRows[lo - 1] : 0;
  return Math.max(floor, answer);
}

export function fscreenX(col: number): number {
  const x = colXAt(col);
  if (x !== undefined) return x;
  const f = state.freeze || { fc: 0 };
  const o = wasm.session_col_offset_px(state.sheet, col);
  return HW + (col < f.fc ? o : o - state.scrollX);
}

export function fscreenY(row: number): number {
  const y = rowYAt(row);
  if (y !== undefined) return y;
  const f = state.freeze || { fr: 0 };
  const o = rowOffsetPx(row);
  return HH + (row < f.fr ? o : o - state.scrollY);
}

export function mergeAt(row: number, col: number): CellRange | undefined {
  return sheetMerges.find((m) => row >= m.r0 && row <= m.r1 && col >= m.c0 && col <= m.c1);
}

export function cellPx(it: FontSizeItem): number { return Math.round(((it.fs || 11) * 4) / 3); }

export function clampScroll(): void {
  state.scrollY = Math.max(0, Math.min(state.scrollY, scrollMeta.maxScrollY));
  state.scrollX = Math.max(0, Math.min(state.scrollX, scrollMeta.maxScrollX));
}

export function boundaryAt(px: number, py: number): { axis: "col" | "row"; index: number } | null {
  if (py < HH && px >= HW) {
    for (let i = 0; i < geo.colX.length; i++) {
      if (Math.abs(px - (geo.colX[i] + geo.colW[i])) <= RESIZE_GRAB)
        return { axis: "col", index: geo.colIdx[i] };
    }
  } else if (px < HW && py >= HH) {
    for (let i = 0; i < geo.rowY.length; i++) {
      if (Math.abs(py - (geo.rowY[i] + geo.rowH[i])) <= RESIZE_GRAB)
        return { axis: "row", index: geo.rowIdx[i] };
    }
  }
  return null;
}

export function spanX(c0: number, c1: number, v: ViewportSize): { x: number; w: number } {
  const f = state.freeze || { fc: 0, fr: 0, bodyX0: HW, bodyY0: HH };
  const lo = c0 < f.fc ? HW : f.bodyX0;
  const hi = c1 < f.fc ? f.bodyX0 : v.w;
  const first = c0 < f.fc ? firstDrawnCol() : firstBodyCol();
  const xa = colXAt(c0), xb = colXAt(c1);
  const left = xa !== undefined ? xa : c0 < first ? lo : hi;
  const right = xb !== undefined ? xb + colWAt(c1) : c1 < first ? lo : hi;
  const x = Math.max(lo, left);
  return { x, w: Math.max(0, Math.min(right, hi) - x) };
}

export function spanY(r0: number, r1: number, v: ViewportSize): { y: number; h: number } {
  const f = state.freeze || { fc: 0, fr: 0, bodyX0: HW, bodyY0: HH };
  const lo = r0 < f.fr ? HH : f.bodyY0;
  const hi = r1 < f.fr ? f.bodyY0 : v.h;
  const first = r0 < f.fr ? firstDrawnRow() : firstBodyRow();
  const ya = rowYAt(r0), yb = rowYAt(r1);
  const top = ya !== undefined ? ya : r0 < first ? lo : hi;
  const bot = yb !== undefined ? yb + rowHAt(r1) : r1 < first ? lo : hi;
  const y = Math.max(lo, top);
  return { y, h: Math.max(0, Math.min(bot, hi) - y) };
}

export function resize(): void {
  invalidateTrackSize();
  const rect = wrap.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.floor(rect.width * dpr);
  canvas.height = Math.floor(rect.height * dpr);
  canvas.style.width = rect.width + "px";
  canvas.style.height = rect.height + "px";
  ctx.setTransform(dpr * state.zoom, 0, 0, dpr * state.zoom, 0, 0);
  draw();
}

export function freezeHandleAt(px: number, py: number): { axis: "col" | "row" } | null {
  if (px >= HW || py >= HH) return null;
  const F = state.freeze || { fc: 0, fr: 0, bodyX0: HW, bodyY0: HH };
  if (F.fc === 0 && px >= HW - FREEZE_HANDLE && py <= HH * 0.62) return { axis: "col" };
  if (F.fr === 0 && py >= HH - FREEZE_HANDLE && px <= HW * 0.62) return { axis: "row" };
  return null;
}

export function freezeHit(px: number, py: number): { axis: "col" | "row" } | null {
  const F = state.freeze || { fc: 0, fr: 0, bodyX0: HW, bodyY0: HH };
  if (F.fc > 0 && py > HH && Math.abs(px - F.bodyX0) <= FREEZE_GRAB) return { axis: "col" };
  if (F.fr > 0 && px > HW && Math.abs(py - F.bodyY0) <= FREEZE_GRAB) return { axis: "row" };
  return null;
}

export function cellAt(px: number, py: number): { row: number; col: number } | null {
  if (px < HW || py < HH) return null;
  return { row: rowAtY(py), col: colAtX(px) };
}

export function snapLeading(px: number, limit: number, frozen: number, isCol: boolean): number {
  if (px >= limit) return limit;
  const abs = Math.max(0, px + frozen);
  const at = isCol ? wasm.session_col_at_px(state.sheet, Math.round(abs)) : rowAtPx(abs);
  const startOf = (i: number): number =>
    (isCol ? wasm.session_col_offset_px(state.sheet, i) : rowOffsetPx(i)) - frozen;
  const start = startOf(at);
  return Math.min(start >= px ? start : startOf(at + 1), limit);
}

export function ensureVisible(row = state.sel.row, col = state.sel.col): void {
  if (!wasm) return;
  const rect = wrap.getBoundingClientRect();
  const f = state.freeze || { fc: 0, fr: 0, bodyX0: HW, bodyY0: HH };
  const z = state.zoom || 1;
  const viewW = rect.width / z - f.bodyX0;
  const viewH = rect.height / z - f.bodyY0;
  const frozenW = fzOffset(col, true, f.fc);
  const frozenH = fzOffset(row, false, f.fr);
  if (col >= f.fc) {
    const cL = wasm.session_col_offset_px(state.sheet, col) - frozenW;
    const cW = (JSON.parse(wasm.session_col_px(state.sheet, col, 1)) as number[])[0] || COL_W;
    if (cL < state.scrollX) state.scrollX = cL;
    else if (cL + cW > state.scrollX + viewW) state.scrollX = snapLeading(cL + cW - viewW, cL, frozenW, true);
  }
  if (row >= f.fr) {
    const rT = rowOffsetPx(row) - frozenH;
    const rH = (JSON.parse(wasm.session_row_px(state.sheet, row, 1)) as number[])[0] || ROW_H;
    if (rT < state.scrollY) state.scrollY = rT;
    else if (rT + rH > state.scrollY + viewH) state.scrollY = snapLeading(rT + rH - viewH, rT, frozenH, false);
  }
  state.scrollX = Math.max(0, state.scrollX);
  state.scrollY = Math.max(0, state.scrollY);
}

export function edgeVelocity(): { sx: number; sy: number; cx: number; cy: number } {
  if (!dragPos) return { sx: 0, sy: 0, cx: 0, cy: 0 };
  const r = canvas.getBoundingClientRect();
  const f = state.freeze || { bodyX0: HW, bodyY0: HH };
  const { px, py } = dragPos;
  const lo_x = f.bodyX0 + AUTOSCROLL_EDGE, hi_x = r.width - AUTOSCROLL_EDGE;
  const lo_y = f.bodyY0 + AUTOSCROLL_EDGE, hi_y = r.height - AUTOSCROLL_EDGE;
  let sx = 0, sy = 0;
  if (state.headerDrag !== "row") {
    if (px > hi_x) sx = px - hi_x; else if (px < lo_x) sx = px - lo_x;
  }
  if (state.headerDrag !== "col") {
    if (py > hi_y) sy = py - hi_y; else if (py < lo_y) sy = py - lo_y;
  }
  const cx = Math.min(Math.max(px, f.bodyX0 + 1), r.width - 2);
  const cy = Math.min(Math.max(py, f.bodyY0 + 1), r.height - 2);
  return { sx, sy, cx, cy };
}

export function dragTargetXY(): { cx: number; cy: number } {
  const { cx, cy } = edgeVelocity();
  if (!dragPos) return { cx, cy };
  const f = state.freeze || { bodyX0: HW, bodyY0: HH };
  const { px, py } = dragPos;
  return {
    cx: px > HW && px < f.bodyX0 ? px : cx,
    cy: py > HH && py < f.bodyY0 ? py : cy,
  };
}

export function fzOffset(_line: number, columns: boolean, count: number): number {
  if (count <= 0) return 0;
  return columns
    ? wasm.session_col_offset_px(state.sheet, count)
    : rowOffsetPx(count);
}

let boundsKey: string | null = null;
let boundsValue: UsedBounds | null = null;
let boundsScans = 0;
export function usedBounds(): UsedBounds {
  let key: string | null = null;
  try {
    if (typeof wasm.session_generation === "function") key = `${state.sheet}|${wasm.session_generation()}`;
  } catch { }
  if (key !== null && key === boundsKey && boundsValue !== null) return { ...boundsValue };
  boundsScans += 1;
  const b = JSON.parse(wasm.session_used_bounds(state.sheet)) as UsedBounds;
  boundsValue = { rows: Math.max(1, b.rows), cols: Math.max(1, b.cols) };
  boundsKey = key;
  return { ...boundsValue };
}

export function hiddenMarkAt(px: number, py: number): HiddenMarkHit | null {
  if (py < HH && px >= HW) {
    const m = hiddenColMarks.find((g) => g.x >= HW && Math.abs(px - g.x) <= 5);
    if (m) return { axis: "col", mark: m };
  }
  if (px < HW && py >= HH) {
    const m = hiddenRowMarks.find((g) => g.y >= HH && Math.abs(py - g.y) <= 5);
    if (m) return { axis: "row", mark: m };
  }
  return null;
}

export function unhideMark(hit: HiddenMarkHit): void {
  const { from, to } = hit.mark;
  const n = to - from + 1;
  tryEdit(() =>
    hit.axis === "col"
      ? wasm.session_unhide_cols(state.sheet, from, to)
      : wasm.session_unhide_rows(state.sheet, from, to),
  );
  if (status) {
    status.textContent = `showed ${n} hidden ${hit.axis === "col" ? "column" : "row"}${n === 1 ? "" : "s"}`;
  }
}

export function outlineToggleAt(px: number, py: number) {
  return outlineToggles.find(
    (t) => px >= t.x && px <= t.x + t.w && py >= t.y && py <= t.y + t.h,
  );
}

export function colAtX(px: number): number {
  for (let i = 0; i < geo.colX.length; i++) if (px < geo.colX[i] + geo.colW[i]) return geo.colIdx[i];
  return geo.colIdx[geo.colIdx.length - 1] ?? state.firstCol;
}

export function rowAtY(py: number): number {
  for (let i = 0; i < geo.rowY.length; i++) if (py < geo.rowY[i] + geo.rowH[i]) return geo.rowIdx[i];
  return geo.rowIdx[geo.rowIdx.length - 1] ?? state.firstRow;
}

export function effectiveRange(): CellRange {
  const r = selRect();
  const b = usedBounds();
  if (state.selKind === "all") return { r0: 0, c0: 0, r1: b.rows - 1, c1: b.cols - 1 };
  if (state.selKind === "rows") return { r0: r.r0, c0: 0, r1: r.r1, c1: b.cols - 1 };
  if (state.selKind === "cols") return { r0: 0, c0: r.c0, r1: b.rows - 1, c1: r.c1 };
  return r;
}

export function filterButtonAt(px: number, py: number) {
  return filterButtons.find(
    (b) => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h,
  );
}

export function anchorPoint(px: number, py: number): { row: number; col: number; dx: number; dy: number } {
  const x = Math.max(HW, px), y = Math.max(HH, py);
  const row = rowAtY(y), col = colAtX(x);
  return { row, col, dx: x - fscreenX(col), dy: y - fscreenY(row) };
}

export function updateGridCounts(): void {
  if (!wasm) return;
  try {
    const b = usedBounds();
    const lastRow = geo.rowIdx?.length ? geo.rowIdx[geo.rowIdx.length - 1] + 1 : 0;
    const lastCol = geo.colIdx?.length ? geo.colIdx[geo.colIdx.length - 1] + 1 : 0;
    canvas.setAttribute("aria-rowcount", String(Math.max(b.rows + 30, lastRow) + 1));
    canvas.setAttribute("aria-colcount", String(Math.max(b.cols + 8, lastCol) + 1));
  } catch {}
}

export function sheetNameAt(i: number): string | null {
  try { return (JSON.parse(wasm.session_sheet_names()) as string[])[i] ?? null; } catch { return null; }
}

export function updateResize(px: number, py: number): void {
  if (!state.resize) return;
  const f = state.freeze || { fc: 0, fr: 0 };
  if (state.resize.axis === "col") {
    const off = wasm.session_col_offset_px(state.sheet, state.resize.index);
    const left = HW + off - (state.resize.index < f.fc ? 0 : state.scrollX);
    state.resize.previewPx = Math.max(MIN_LINE, Math.round(px - left));
  } else {
    const off = rowOffsetPx(state.resize.index);
    const top = HH + off - (state.resize.index < f.fr ? 0 : state.scrollY);
    state.resize.previewPx = Math.max(MIN_LINE, Math.round(py - top));
  }
  if (state.resize.scope === "one") {
    try {
      wasm.session_preview_line_size(
        state.sheet,
        state.resize.index,
        state.resize.previewPx,
        state.resize.axis === "col",
      );
      invalidateGrowth();
    } catch { }
  }
  draw();
}
