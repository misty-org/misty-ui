// SPDX-License-Identifier: Apache-2.0

import { editorSignal } from "./domRoot";
import { setRootData } from "./rootState";
import { setSheetsUi } from "./sheetsUiStore";
import {
  CHART_HANDLE,
  FREEZE_HANDLE,
  HH,
  HW,
  REF_COLORS,
  _fontStackCache,
  anchoredRect,
  canvas,
  cellPx,
  chartDrag,
  chartDragRect,
  chartFrames,
  chartHandlePoints,
  chartSel,
  clearHeightMemo,
  colWAt,
  colXAt,
  colors,
  ctx,
  draw,
  editSurface,
  filterButtons,
  geoItems,
  growthPrefix,
  growthRows,
  heightMemo,
  imageCache,
  invalidateGrowth,
  mirrorFor,
  offCanvas,
  readColors,
  refMirrors,
  refSpans,
  rowHAt,
  rowYAt,
  spanX,
  spanY,
  state,
  syncGrowth,
  syncMirrorBox,
  tableTextAt,
  traceBlocks,
  traceMode,
  wasm,
} from "./editor.core";

export interface ImageAnchor {
  r0: number;
  c0: number;
  r1: number;
  c1: number;
  fx?: number;
  fy?: number;
  tx?: number;
  ty?: number;
  part: string;
}

export interface CellRun {
  t: string;
  b?: boolean;
  i?: boolean;
  fn?: string;
  fs?: number;
  fc?: string;
  va?: string;
  u?: boolean;
  st?: boolean;
}

export interface CellPaintItem {
  r: number;
  c: number;
  t?: string | number | null;
  w?: boolean;
  rot?: number;
  fs?: number;
  b?: boolean;
  i?: boolean;
  fn?: string;
  fc?: string;
  bg?: string;
  bg2?: string;
  pat?: string;
  grad?: { deg?: number; stops: { p: number; c: string }[] };
  va?: string;
  a?: string;
  cl?: boolean;
  shrink?: boolean;
  in?: number;
  sup?: string;
  n?: boolean | number;
  gv?: number;
  u?: boolean;
  uk?: string;
  st?: boolean;
  bar?: number;
  barc?: string;
  bd?: { t?: string; b?: string; l?: string; r?: string; d?: string; du?: string; dd?: string };
  nt?: boolean;
  cm?: boolean;
  hl?: boolean;
  err?: boolean;
  er?: boolean;
  runs?: CellRun[];
}

export interface PaintViewport {
  w: number;
  h: number;
}

export interface TableOutline {
  border: string;
  r0: number;
  c0: number;
  r1: number;
  c1: number;
  headers?: number;
  totals?: number;
  headerText?: string;
  bodyText?: string;
  headerFill?: string;
  bandFill?: string;
  bodyFill?: string;
  stripes?: boolean;
  colStripes?: boolean;
  firstCol?: boolean;
  lastCol?: boolean;
  name?: string;
}

export interface TableOutlineGeo {
  cols: number;
  rows: number;
  colIdx: number[];
  rowIdx: number[];
}

export interface FilterRegionInfo {
  r0: number;
  c0: number;
  r1: number;
  c1: number;
  cols: Set<number>;
}

export interface CjkVariant {
  region: string;
  family: string;
  weight: number | string;
  sha256_16?: string[];
}

export interface CjkManifest {
  variants: Record<string, CjkVariant>;
  regions: Record<string, string[]>;
}

interface FontNeedEntry {
  chain: string[];
  chars: string;
}

export type WithQuadFn = (row: number, col: number, fn: () => void) => void;
export function imageFor(part: string): HTMLImageElement | false | null {
  const hit = imageCache.get(part);
  if (hit !== undefined) return hit;
  imageCache.set(part, null);
  let url = "";
  try { url = wasm.session_image_data(part); } catch {}
  if (!url) return null;
  const img = new Image();
  img.onload = () => { imageCache.set(part, img); draw(); };
  img.onerror = () => imageCache.set(part, false);
  img.src = url;
  return null;
}

export function drawImages(): void {
  if (!wasm) return;
  let images: ImageAnchor[] = [];
  try { images = JSON.parse(wasm.session_images(state.sheet)) as ImageAnchor[]; } catch { return; }
  for (const im of images) {
    const { x: x0, y: y0, w, h } = anchoredRect(im);
    if (offCanvas({ x: x0, y: y0, w, h })) continue;
    const img = imageFor(im.part);
    if (!img) continue;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, w, h);
    ctx.clip();
    const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
    ctx.drawImage(img, x0 + (w - dw) / 2, y0 + (h - dh) / 2, dw, dh);
    ctx.restore();
  }
}

export function drawChartSelection(): void {
  if (chartDrag) {
    const r = chartDragRect();
    if (r) {
      ctx.save();
      ctx.strokeStyle = colors.accent || "#4472C4";
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w, r.h);
      ctx.restore();
    }
  }
  const sel = chartSel;
  if (!sel || sel.sheet !== state.sheet) return;
  const frame = chartFrames.find((f) => f.index === sel.index);
  if (!frame) return;
  ctx.save();
  ctx.strokeStyle = colors.accent || "#4472C4";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(frame.x + 0.5, frame.y + 0.5, frame.w - 1, frame.h - 1);
  ctx.fillStyle = colors.bg;
  for (const [hx, hy] of chartHandlePoints(frame)) {
    ctx.beginPath();
    ctx.arc(hx, hy, CHART_HANDLE, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function cellFg(it: CellPaintItem): string {
  if (it.fc) return "#" + it.fc;
  if (it.bg) return contrastInk(it.bg);
  return tableTextAt(it.r, it.c) || colors.fg;
}

export function neededRowHeight(it: CellPaintItem, colWidth: number): number | null {
  const key = `${it.t}\u0000${it.w ? 1 : 0}\u0000${it.rot || 0}\u0000${it.fs || 0}\u0000${it.b ? 1 : 0}\u0000${it.i ? 1 : 0}\u0000${it.fn || ""}\u0000${Math.round(colWidth)}`;
  const hit = heightMemo.get(key);
  if (hit !== undefined) return hit;
  const value = measureRowHeight(it, colWidth);
  if (heightMemo.size < 50000) heightMemo.set(key, value);
  return value;
}

export function measureRowHeight(it: CellPaintItem, colWidth: number): number | null {
  if (it.rot) {
    ctx.font = cellFont(it);
    let needed: number;
    if (it.rot === 255) {
      needed = [...String(it.t)].length * cellLineH(it) + 6;
    } else {
      const deg = it.rot <= 90 ? it.rot : it.rot - 90;
      needed = Math.abs(Math.sin((deg * Math.PI) / 180)) * textWidth(ctx.font, String(it.t))
        + cellPx(it) + 6;
    }
    return Math.min(needed, 409);
  }
  if (it.w) {
    const lines = String(it.t)
      .split("\n")
      .flatMap((seg) => wrapLines({ ...it, t: seg }, colWidth - 8));
    return lines.length * cellLineH(it) + 6;
  }
  if (it.fs) return cellPx(it) + 5;
  return null;
}

export function growthBefore(row: number): number {
  syncGrowth();
  if (!growthRows.length) return 0;
  let lo = 0, hi = growthRows.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (growthRows[mid] < row) lo = mid + 1; else hi = mid;
  }
  return growthPrefix[lo];
}

export function fontStack(fn: string | undefined, region = ""): string {
  const key = (fn || "") + "\u0000" + region;
  let s = _fontStackCache.get(key);
  if (s === undefined) {
    try {
      s = region ? wasm.font_css_stack_for(fn || "", region) : wasm.font_css_stack(fn || "");
    } catch { s = "system-ui, sans-serif"; }
    _fontStackCache.set(key, s);
  }
  return s;
}

export function cellFont(it: Partial<CellPaintItem>): string {
  const weight = it.b ? "600 " : "";
  const slant = it.i ? "italic " : "";
  const text = it.t == null ? "" : String(it.t);
  const region = hasCjk(text) ? cjkRegion(it.fn, text) : "";
  const font = `${slant}${weight}${cellPx(it)}px ${fontStack(it.fn, region)}`;
  if (region) requestCjkLoad(font, text);
  return font;
}

const CJK_RE = /[ᄀ-ᇿ⺀-⿟⿰-〿぀-鿿ꥠ-꥿가-퟿豈-﫿︐-︟︰-﹏＀-￯]|[\u{1f200}-\u{1f2ff}\u{20000}-\u{3134f}]/u;
const CJK_BASE = new URL(/* @vite-ignore */ "../../office-fonts/cjk/", import.meta.url);
const cjkBase = CJK_BASE;
let cjkManifest: Promise<CjkManifest | null> | null = null;
let cjkReady: Promise<boolean> | null = null;
let cjkFacesAdded = false;
const cjkRegions = new Map<string, string>();
const cjkAsked = new Set<string>();
const cjkSlicesRegistered = new Set<string>();
const cjkRangeIndex = new Map<string, [number, number, number][]>();

export function hasCjk(text: string): boolean {
  return CJK_RE.test(text);
}

function cjkRegion(fn: string | undefined, text: string): string {
  const key = (fn || "") + "\u0000" + text;
  const cached = cjkRegions.get(key);
  if (cached !== undefined) return cached;
  let r = "";
  try { r = wasm.cjk_region_for(fn || "", text); } catch { r = ""; }
  if (cjkRegions.size >= 20_000) cjkRegions.clear();
  cjkRegions.set(key, r);
  return r;
}

export function loadCjkManifest(): Promise<CjkManifest | null> {
  const from = (base: string | URL): Promise<CjkManifest | null> => fetch(new URL("manifest.json", base))
    .then((r) => (r.ok ? (r.json() as Promise<CjkManifest>) : null))
    .catch(() => null);
  cjkManifest ??= from(CJK_BASE);
  return cjkManifest;
}

function sliceUrl(manifest: CjkManifest, key: string, index: number): URL {
  const variant = manifest.variants[key] ? key : "sc-sans-400";
  const sha = manifest.variants[variant]?.sha256_16?.[index] ?? "";
  return new URL(`${variant}/${String(index).padStart(3, "0")}.woff2${sha ? `?h=${sha}` : ""}`, cjkBase);
}

export function ensureCjkFaces(): Promise<boolean> {
  cjkReady ??= loadCjkManifest().then((m) => {
    if (!m || typeof FontFace === "undefined") return false;
    for (const [key, v] of Object.entries(m.variants)) {
      (m.regions[v.region] || []).forEach((ranges, i) => {
        if (!ranges) return;
        const face = new FontFace(v.family, `url("${sliceUrl(m, key, i)}") format("woff2")`, {
          weight: String(v.weight),
          style: "normal",
          display: "swap",
          unicodeRange: ranges.split(",").map((p) => "U+" + p).join(","),
        });
        document.fonts.add(face);
      });
    }
    cjkFacesAdded = true;
    return true;
  });
  return cjkReady;
}

function cjkLoadFont(font: string): string {
  const at = font.indexOf('"Misty Sheets CJK ');
  if (at < 0) return font;
  const end = font.indexOf('"', at + 1);
  const head = font.slice(0, font.search(/\d[\d.]*px/));
  const size = font.match(/\d[\d.]*px/)?.[0] ?? "";
  return `${head}${size} ${font.slice(at, end + 1)}`;
}

function requestCjkLoad(font: string, text: string): void {
  const key = font + "\u0000" + text;
  if (cjkAsked.has(key)) return;
  if (cjkAsked.size >= 20_000) cjkAsked.clear();
  cjkAsked.add(key);
  void ensureCjkFaces().then((ok) => (ok ? document.fonts.load(cjkLoadFont(font), text) : undefined)).catch(() => {});
}

export async function cjkFontsLoaded(font: string, text: string): Promise<void> {
  if (!(await ensureCjkFaces())) return;
  try { await document.fonts.load(cjkLoadFont(font), text); } catch {}
}

export function cjkFontsReady(font: string, text: string): boolean {
  if (!hasCjk(text)) return true;
  if (!cjkFacesAdded) return false;
  try { return document.fonts.check(cjkLoadFont(font), text); } catch { return true; }
}

export function initPaintFontListener(): void {
  if (typeof document !== "undefined" && document.fonts?.addEventListener) {
    document.fonts.addEventListener("loadingdone", () => {
      textWidthCache.clear();
      try { clearHeightMemo(); invalidateGrowth(); } catch {}
      try { draw(); } catch {}
    }, { signal: editorSignal() });
  }
}

function sliceFor(manifest: CjkManifest, region: string, cp: number): number {
  let spans = cjkRangeIndex.get(region);
  if (!spans) {
    spans = [];
    (manifest.regions[region] || []).forEach((line, i) => {
      for (const part of line.split(",")) {
        if (!part) continue;
        const [a, b] = part.split("-");
        spans!.push([parseInt(a, 16), parseInt(b ?? a, 16), i]);
      }
    });
    spans.sort((x, y) => x[0] - y[0]);
    cjkRangeIndex.set(region, spans);
  }
  let lo = 0, hi = spans.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (spans[mid][0] <= cp) lo = mid + 1; else hi = mid;
  }
  const hit = spans[lo - 1];
  return hit && cp <= hit[1] ? hit[2] : -1;
}

export async function ensureExportFonts(sheet: number): Promise<number> {
  const m = await loadCjkManifest();
  if (!m) return 0;
  let fetched = 0;
  const tried = new Set<string>();
  for (let round = 0; round < 3; round += 1) {
    let needs: FontNeedEntry[];
    try { needs = JSON.parse(wasm.session_export_pdf_font_needs(sheet)) as FontNeedEntry[]; } catch { return fetched; }
    const files = new Map<string, [string, number]>();
    for (const { chain, chars } of needs) {
      for (const ch of chars) {
        const cp = ch.codePointAt(0);
        if (cp === undefined) continue;
        for (const key of chain) {
          const v = m.variants[key];
          if (!v) continue;
          const index = sliceFor(m, v.region, cp);
          if (index < 0) continue;
          const name = `${key}/${index}`;
          if (!cjkSlicesRegistered.has(name) && !tried.has(name)) files.set(name, [key, index]);
          break;
        }
      }
    }
    if (!files.size) return fetched;
    const queue = [...files.entries()];
    const worker = async (): Promise<void> => {
      while (queue.length) {
        const entry = queue.shift();
        if (!entry) break;
        const [name, [key, index]] = entry;
        tried.add(name);
        try {
          const r = await fetch(sliceUrl(m, key, index));
          if (!r.ok) continue;
          wasm.register_font_slice(key, new Uint8Array(await r.arrayBuffer()));
          cjkSlicesRegistered.add(name);
          fetched += 1;
        } catch {}
      }
    };
    await Promise.all(Array.from({ length: Math.min(8, queue.length) }, worker));
  }
  return fetched;
}

export function runFont(it: CellPaintItem, run: CellRun): string {
  const merged = {
    b: run.b ?? it.b,
    i: run.i ?? it.i,
    fn: run.fn ?? it.fn,
    fs: run.fs ?? it.fs,
  };
  const px = run.va ? Math.max(7, cellPx(merged) * 0.72) : cellPx(merged);
  const weight = merged.b ? "600 " : "";
  const slant = merged.i ? "italic " : "";
  const text = run.t == null ? "" : String(run.t);
  const region = hasCjk(text) ? cjkRegion(merged.fn, text) : "";
  const font = `${slant}${weight}${px}px ${fontStack(merged.fn, region)}`;
  if (region) requestCjkLoad(font, text);
  return font;
}

export function runsWidth(it: CellPaintItem): number {
  const saved = ctx.font;
  let total = 0;
  for (const run of it.runs ?? []) {
    total += textWidth(runFont(it, run), run.t);
  }
  ctx.font = saved;
  return total;
}

export function drawRuns(it: CellPaintItem, x: number, y: number): number {
  const saved = ctx.font;
  const savedFill = ctx.fillStyle;
  let cursor = x;
  for (const run of it.runs ?? []) {
    ctx.font = runFont(it, run);
    ctx.fillStyle = run.fc ? "#" + run.fc : (cellFg(it));
    const shift = run.va === "superscript" ? -cellPx(it) * 0.32
      : run.va === "subscript" ? cellPx(it) * 0.18
      : 0;
    ctx.fillText(run.t, cursor, y + shift);
    const w = textWidth(ctx.font, run.t);
    if (run.u || run.st) {
      const ly = run.st ? y + shift - cellPx(it) * 0.28 : y + shift + 2.5;
      ctx.fillRect(cursor, ly, w, 1);
    }
    cursor += w;
  }
  ctx.font = saved;
  ctx.fillStyle = savedFill;
  return cursor - x;
}

export function cellLineH(it: CellPaintItem): number { return cellPx(it) + 4; }

export function textY(it: CellPaintItem, yTop: number, h: number, lineH: number): number {
  if (it.va === "t") return yTop + lineH / 2 + 2;
  if (it.va === "b") return yTop + h - lineH / 2 - 2;
  return yTop + h / 2;
}

export function wrapLines(it: CellPaintItem, maxW: number): string[] {
  const text = String(it.t);
  if (text.includes("\n")) {
    return text.split("\n").flatMap((seg) => wrapLines({ ...it, t: seg }, maxW));
  }
  ctx.font = cellFont(it);
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const test = line ? line + " " + word : word;
    if (textWidth(ctx.font, test) <= maxW || !line) {
      if (!line && textWidth(ctx.font, word) > maxW) {
        let chunk = "";
        for (const ch of word) {
          if (chunk && textWidth(ctx.font, chunk + ch) > maxW) { lines.push(chunk); chunk = ch; }
          else chunk += ch;
        }
        line = chunk;
      } else line = test;
    } else { lines.push(line); line = word; }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

export function borderWidth(style: string): number {
  if (style === "thick" || style === "double") return 2;
  if (style === "medium" || style === "mediumDashed") return 1.5;
  return 1;
}

export function drawEdge(
  spec: string | null | undefined,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): void {
  if (!spec) return;
  const sep = spec.indexOf(":");
  const style = sep >= 0 ? spec.slice(0, sep) : spec;
  const color = sep >= 0 ? spec.slice(sep + 1) : "";
  const width = borderWidth(style);
  ctx.strokeStyle = color ? "#" + color : colors.fg;
  ctx.setLineDash(style === "dashed" || style === "mediumDashed" ? [4, 2] : style === "dotted" ? [1, 2] : []);
  if (style === "double") {
    ctx.lineWidth = 1;
    const vertical = Math.abs(x1 - x0) < Math.abs(y1 - y0);
    for (const d of [-1, 1]) {
      const dx = vertical ? d : 0;
      const dy = vertical ? 0 : d;
      ctx.beginPath();
      ctx.moveTo(Math.floor(x0) + dx + 0.5, Math.floor(y0) + dy + 0.5);
      ctx.lineTo(Math.floor(x1) + dx + 0.5, Math.floor(y1) + dy + 0.5);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    return;
  }
  ctx.lineWidth = width;
  const off = width === 1 ? 0.5 : 0;
  ctx.beginPath();
  ctx.moveTo(Math.floor(x0) + off, Math.floor(y0) + off);
  ctx.lineTo(Math.floor(x1) + off, Math.floor(y1) + off);
  ctx.stroke();
  ctx.setLineDash([]);
}

export function quadClip(
  row: number,
  col: number,
  v: PaintViewport,
): { x: number; y: number; w: number; h: number } {
  const f = state.freeze || { fc: 0, fr: 0, bodyX0: HW, bodyY0: HH };
  const x0 = col < f.fc ? HW : f.bodyX0, x1 = col < f.fc ? f.bodyX0 : v.w;
  const y0 = row < f.fr ? HH : f.bodyY0, y1 = row < f.fr ? f.bodyY0 : v.h;
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

export function drawFreezeHandles(): void {
  const F = state.freeze || { fc: 0, fr: 0, bodyX0: HW, bodyY0: HH };
  ctx.save();
  ctx.fillStyle = colors.freezeLine;
  ctx.globalAlpha = 0.55;
  if (F.fc === 0) {
    ctx.fillRect(HW - FREEZE_HANDLE + 2, HH * 0.18, FREEZE_HANDLE - 3, HH * 0.44);
  }
  if (F.fr === 0) {
    ctx.fillRect(HW * 0.18, HH - FREEZE_HANDLE + 2, HW * 0.44, FREEZE_HANDLE - 3);
  }
  ctx.restore();
}

const TEXT_WIDTH_CAP = 100_000;
const textWidthCache = new Map<string, number>();
export const textWidthStats = { hits: 0, misses: 0 };

export function textWidth(font: string, text: string): number {
  const key = font + "\u0000" + text;
  const held = textWidthCache.get(key);
  if (held !== undefined) {
    textWidthStats.hits += 1;
    return held;
  }
  textWidthStats.misses += 1;
  if (textWidthCache.size >= TEXT_WIDTH_CAP) textWidthCache.clear();
  ctx.font = font;
  const w = ctx.measureText(text).width;
  textWidthCache.set(key, w);
  return w;
}

const GENERAL_FIT_CAP = 20_000;
const generalFitCache = new Map<string, string | null>();
export function fitGeneral(font: string, value: number, text: string, room: number): string | null {
  if (!wasm || typeof wasm.general_fit !== "function") return null;
  const key = font + "\u0000" + value + "\u0000" + Math.floor(room);
  const held = generalFitCache.get(key);
  if (held !== undefined) return held;
  let found: string | null = null;
  for (let n = String(text).length - 1; n >= 1; n -= 1) {
    let s = "";
    try { s = wasm.general_fit(value, n); } catch { break; }
    if (!s) break;
    if (textWidth(font, s) <= room) { found = s; break; }
    n = Math.min(n, s.length);
  }
  if (generalFitCache.size >= GENERAL_FIT_CAP) generalFitCache.clear();
  generalFitCache.set(key, found);
  return found;
}

export function drawMoveDropIndicator(v: PaintViewport): void {
  const d = state.moveDrag;
  if (!d) return;
  ctx.save();
  ctx.strokeStyle = colors.accent || "#2563eb";
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (d.axis === "col") {
    const x = colXAt(d.before) ?? v.w;
    ctx.moveTo(x, 0);
    ctx.lineTo(x, v.h);
  } else {
    const y = rowYAt(d.before) ?? v.h;
    ctx.moveTo(0, y);
    ctx.lineTo(v.w, y);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawMoveGhost(v: PaintViewport): void {
  const d = state.moveDrag;
  if (!d || d.px === undefined || d.px0 === undefined) return;
  const src = d.axis === "col"
    ? { ...spanX(d.at, d.at + d.count - 1, v), y: 0, h: v.h }
    : { ...spanY(d.at, d.at + d.count - 1, v), x: 0, w: v.w };
  if (!(src.w > 1) || !(src.h > 1)) return;
  const dx = d.axis === "col" ? d.px - d.px0 : 0;
  const dy = d.axis === "row" ? (d.py ?? 0) - (d.py0 ?? 0) : 0;

  const m = ctx.getTransform();
  const kx = m.a || 1, ky = m.d || 1;
  const bw = Math.max(0, Math.min(src.w * kx, canvas.width - src.x * kx));
  const bh = Math.max(0, Math.min(src.h * ky, canvas.height - src.y * ky));
  if (bw < 1 || bh < 1) return;
  ctx.save();
  ctx.globalAlpha = 0.62;
  ctx.shadowColor = "rgba(15,23,42,0.35)";
  ctx.shadowBlur = 10;
  ctx.drawImage(
    canvas,
    src.x * kx, src.y * ky, bw, bh,
    src.x + dx, src.y + dy, bw / kx, bh / ky,
  );
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.rect(-1e6, -1e6, 2e6, 2e6);
  ctx.rect(src.x + dx, src.y + dy, src.w, src.h);
  ctx.clip("evenodd");
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = colors.bg || "#fff";
  ctx.fillRect(src.x, src.y, src.w, src.h);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = colors.accent || "#2563eb";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(src.x + dx + 0.75, src.y + dy + 0.75, src.w - 1.5, src.h - 1.5);
  ctx.restore();
}

export function drawFreezeDividers(v: PaintViewport): void {
  const F = state.freeze || { fc: 0, fr: 0, bodyX0: HW, bodyY0: HH };
  const drag = state.freezeDrag;
  const showCol = F.fc > 0 || (drag && drag.axis === "col");
  const showRow = F.fr > 0 || (drag && drag.axis === "row");
  if (!showCol && !showRow) return;
  ctx.save();
  const line = colors.freezeLine || "#5f6368";
  if (showCol) {
    const x = drag && drag.axis === "col" ? drag.px : F.bodyX0;
    const g = ctx.createLinearGradient(x, 0, x + 7, 0);
    g.addColorStop(0, "rgba(60,64,72,0.20)"); g.addColorStop(1, "rgba(60,64,72,0)");
    ctx.fillStyle = g; ctx.fillRect(x, 0, 7, v.h);
    ctx.strokeStyle = line; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 1, 0); ctx.lineTo(x - 1, v.h); ctx.stroke();
  }
  if (showRow) {
    const y = drag && drag.axis === "row" ? drag.py : F.bodyY0;
    const g = ctx.createLinearGradient(0, y, 0, y + 7);
    g.addColorStop(0, "rgba(60,64,72,0.20)"); g.addColorStop(1, "rgba(60,64,72,0)");
    ctx.fillStyle = g; ctx.fillRect(0, y, v.w, 7);
    ctx.strokeStyle = line; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, y - 1); ctx.lineTo(v.w, y - 1); ctx.stroke();
  }
  ctx.restore();
}

export function drawStretched(line: string, x0: number, width: number, y: number): void {
  const words = String(line).split(/\s+/).filter(Boolean);
  const prev = ctx.textAlign;
  ctx.textAlign = "left";
  if (words.length < 2) {
    ctx.fillText(String(line), x0, y);
    ctx.textAlign = prev;
    return;
  }
  const ink = words.reduce((sum, wd) => sum + textWidth(ctx.font, wd), 0);
  const gap = (width - ink) / (words.length - 1);
  if (gap <= 0) {
    ctx.fillText(String(line), x0, y);
    ctx.textAlign = prev;
    return;
  }
  let wx = x0;
  for (const wd of words) {
    ctx.fillText(wd, wx, y);
    wx += textWidth(ctx.font, wd) + gap;
  }
  ctx.textAlign = prev;
}

export function tintColor(hex: string, tint: number): string {
  const n = parseInt(hex, 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) =>
    tint >= 0 ? c + (255 - c) * tint : c * (1 + tint),
  );
  return ch.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("").toUpperCase();
}

export function drawTableOutlines(
  withQuad: WithQuadFn,
  tables: TableOutline[],
  geo: TableOutlineGeo,
): void {
  for (const t of tables) {
    const border = "#" + t.border;
    const yTop = rowYAt(t.r0);
    const yBot = rowYAt(t.r1);
    const hBot = yBot === undefined ? 0 : rowHAt(t.r1);
    for (let i = 0; i < geo.cols; i += 1) {
      const c = geo.colIdx[i];
      if (c < t.c0 || c > t.c1) continue;
      const cx = colXAt(c);
      if (cx === undefined) continue;
      const cw = colWAt(c);
      if (yTop !== undefined) {
        withQuad(t.r0, c, () => { ctx.fillStyle = border; ctx.fillRect(cx, yTop, cw, 1); });
      }
      if (yBot !== undefined) {
        withQuad(t.r1, c, () => { ctx.fillStyle = border; ctx.fillRect(cx, yBot + hBot - 1, cw, 1); });
      }
    }
    const xL = colXAt(t.c0);
    const xR = colXAt(t.c1);
    const wR = xR === undefined ? 0 : colWAt(t.c1);
    for (let i = 0; i < geo.rows; i += 1) {
      const r = geo.rowIdx[i];
      if (r < t.r0 || r > t.r1) continue;
      const ry = rowYAt(r);
      if (ry === undefined) continue;
      const rh = rowHAt(r);
      if (xL !== undefined) {
        withQuad(r, t.c0, () => { ctx.fillStyle = border; ctx.fillRect(xL, ry, 1, rh); });
      }
      if (xR !== undefined) {
        withQuad(r, t.c1, () => { ctx.fillStyle = border; ctx.fillRect(xR + wR - 1, ry, 1, rh); });
      }
    }
  }
}

export const FILTER_ARROW_W = 18;

export function drawFilterRegion(withQuad: WithQuadFn, filterInfo: FilterRegionInfo): void {
  const row = filterInfo.r0;
  const y = rowYAt(row);
  if (y === undefined) return;
  const ch = rowHAt(row);
  const fillOf = new Map<number, string>();
  for (const it of geoItems) if (it.r === row && it.bg) fillOf.set(it.c, it.bg);

  for (let col = filterInfo.c0; col <= filterInfo.c1; col++) {
    const x = colXAt(col);
    if (x === undefined) continue;
    const cw = colWAt(col);
    if (cw < 18) continue;
    const size = 12;
    const bx = Math.round(x + cw - size - 4), by = Math.round(y + (ch - size) / 2);
    const active = filterInfo.cols.has(col);
    const ink = contrastInk(fillOf.get(col));
    withQuad(row, col, () => {
      ctx.save();
      const mx = bx + size / 2, my = by + size / 2;
      ctx.fillStyle = ink;
      ctx.globalAlpha = active ? 1 : 0.75;
      ctx.beginPath();
      if (active) {
        ctx.moveTo(mx - 5, my - 4.5);
        ctx.lineTo(mx + 5, my - 4.5);
        ctx.lineTo(mx + 1.6, my - 0.6);
        ctx.lineTo(mx + 1.6, my + 4.5);
        ctx.lineTo(mx - 1.6, my + 4.5);
        ctx.lineTo(mx - 1.6, my - 0.6);
      } else {
        ctx.moveTo(mx - 4, my - 2.2);
        ctx.lineTo(mx + 4, my - 2.2);
        ctx.lineTo(mx, my + 2.8);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
    filterButtons.push({ x: bx, y: by, w: size, h: size, col, row });
  }
}

export function contrastInk(hex: string | undefined): string {
  if (!hex || hex.length < 6) return colors.fg;
  const lin = (c: number): number => {
    const v = parseInt(hex.slice(c, c + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const l = 0.2126 * lin(0) + 0.7152 * lin(2) + 0.0722 * lin(4);
  return l > 0.179 ? "#111418" : "#ffffff";
}

export function drawTraceArrows(withQuad: WithQuadFn): void {
  if (!traceBlocks.length) return;
  const tx = colXAt(state.sel.col), ty = rowYAt(state.sel.row);
  if (tx === undefined || ty === undefined) return;
  const tcx = tx + colWAt(state.sel.col) / 2, tcy = ty + rowHAt(state.sel.row) / 2;
  ctx.save();
  ctx.strokeStyle = traceMode === "dep" ? "#a142f4" : "#1a73e8";
  ctx.fillStyle = ctx.strokeStyle;
  ctx.lineWidth = 1.5;
  for (const b of traceBlocks) {
    const x = colXAt(b.c0), y = rowYAt(b.r0);
    if (x === undefined || y === undefined) continue;
    const x1 = (colXAt(b.c1) ?? x) + colWAt(b.c1);
    const y1 = (rowYAt(b.r1) ?? y) + rowHAt(b.r1);
    withQuad(b.r0, b.c0, () => {
      ctx.strokeRect(x + 0.5, y + 0.5, x1 - x - 1, y1 - y - 1);
      const bcx = (x + x1) / 2, bcy = (y + y1) / 2;
      const [fx, fy, txx, tyy] = traceMode === "dep"
        ? [tcx, tcy, bcx, bcy]
        : [bcx, bcy, tcx, tcy];
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(txx, tyy);
      ctx.stroke();
      const ang = Math.atan2(tyy - fy, txx - fx);
      ctx.beginPath();
      ctx.moveTo(txx, tyy);
      ctx.lineTo(txx - 8 * Math.cos(ang - 0.4), tyy - 8 * Math.sin(ang - 0.4));
      ctx.lineTo(txx - 8 * Math.cos(ang + 0.4), tyy - 8 * Math.sin(ang + 0.4));
      ctx.closePath();
      ctx.fill();
    });
  }
  ctx.restore();
}

export function paintRefTokens(): void {
  const surface = editSurface;
  if (!surface) return;
  const m = refMirrors.get(surface);
  if (!refSpans.length) {
    if (m) m.style.display = "none";
    surface.classList.remove("tinted");
    setSheetsUi({ refMirror: null });
    return;
  }
  const mirror = mirrorFor(surface);
  if (!mirror) return;
  syncMirrorBox(surface, mirror);
  mirror.style.display = "";
  surface.classList.add("tinted");

  const text = surface.value;
  const parts: [string, string | null][] = [];
  let at = 0;
  refSpans.forEach((r, i) => {
    const start = Math.max(at, Math.min(r.s, text.length));
    const end = Math.max(start, Math.min(r.e, text.length));
    if (start > at) parts.push([text.slice(at, start), null]);
    parts.push([text.slice(start, end), REF_COLORS[i % REF_COLORS.length]]);
    at = end;
  });
  parts.push([text.slice(at), null]);
  const target = surface.id === "formula-input" ? "formula" : "inline";
  setSheetsUi({ refMirror: { target, parts } });
  mirror.scrollLeft = surface.scrollLeft;
  mirror.scrollTop = surface.scrollTop;
}

let themeChoice: string | null = null;

export function currentTheme(): string {
  if (themeChoice === null) {
    themeChoice = localStorage.getItem("misty-sheets-theme") || "auto";
  }
  return themeChoice;
}

export function applyTheme(theme: string): void {
  themeChoice = theme;
  setRootData("html", "theme", theme === "auto" ? null : theme);
  localStorage.setItem("misty-sheets-theme", theme);
  readColors();
  draw();
}

export function applyAccent(_color: string): void {
  // Misty graytone theme owns all UI chrome accents.
  readColors();
  draw();
}

