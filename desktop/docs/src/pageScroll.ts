// SPDX-License-Identifier: Apache-2.0

import { TWIPS_PER_INCH } from "./units";

export interface PageSize {
  widthTwip: number;
  heightTwip: number;
}

export interface PageBandOptions {
  gap?: number;
  maxScroll?: number;
  snap?: number;
  rowWidth?: number;
}

export interface PageBand {
  count: number;
  gap: number;
  tops: Float64Array;
  heights: Float64Array;
  widths: Float64Array;
  lefts?: Float64Array;
  columns?: number;
  width: number;
  docHeight: number;
  height: number;
  scale: number;
}

export interface PageGridOptions {
  on: unknown;
  availableWidth?: number;
}

export interface PageClientRect {
  left: number;
  top: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
  x: number;
  y: number;
}

export const PAGE_GAP_PX = 22;

export const MAX_SCROLL_PX = 8_000_000;

export const PAGE_WINDOW_OVERSCAN_PX = 1000;

export function pageBandPitch(reflowing: boolean, ratio: number = backingRatio()): PageBandOptions {
  if (reflowing) return { gap: 0, maxScroll: MAX_SCROLL_PX, snap: ratio };
  return pageGrid.on
    ? { gap: PAGE_GAP_PX, maxScroll: MAX_SCROLL_PX, rowWidth: pageGrid.availableWidth }
    : { gap: PAGE_GAP_PX, maxScroll: MAX_SCROLL_PX };
}

const pageGrid = { on: false, availableWidth: 0 };

export function setPageGrid({ on, availableWidth = 0 }: PageGridOptions): void {
  pageGrid.on = Boolean(on);
  pageGrid.availableWidth = Math.max(0, Number(availableWidth) || 0);
}

export function pageBandLeft(band: PageBand, index: number): number {
  if (band.lefts) return band.lefts[index];
  return Math.round((band.width - band.widths[index]) / 2);
}

export const MAX_BACKING_RATIO = 2;

export function backingRatio(view: { devicePixelRatio?: number } | null | undefined = globalThis): number {
  return Math.min(view?.devicePixelRatio || 1, MAX_BACKING_RATIO);
}

export function rasterExtent(twip: number, dpi: number): number {
  const f = Math.fround;
  return f(f(f(twip) * f(dpi)) / TWIPS_PER_INCH);
}

export function buildPageBand(sizes: ArrayLike<PageSize>, cssPerTwip: number, options: PageBandOptions = {}): PageBand {
  const gap = options.gap ?? PAGE_GAP_PX;
  const maxScroll = options.maxScroll ?? MAX_SCROLL_PX;
  const snap = (options.snap ?? 0) > 0 ? (options.snap as number) : 0;
  const count = sizes.length;
  const tops = new Float64Array(count);
  const heights = new Float64Array(count);
  const widths = new Float64Array(count);
  let y = 0;
  let width = 0;
  const dpi = snap ? cssPerTwip * TWIPS_PER_INCH * snap : 0;
  if (!snap && (options.rowWidth ?? 0) > 0 && count > 1) {
    return buildPageGrid(sizes, cssPerTwip, gap, maxScroll, options.rowWidth as number);
  }
  let row = 0;
  for (let i = 0; i < count; i++) {
    if (snap) {
      const exact = rasterExtent(sizes[i].heightTwip, dpi);
      const w = Math.ceil(rasterExtent(sizes[i].widthTwip, dpi)) / snap;
      tops[i] = row / snap;
      heights[i] = Math.ceil(exact) / snap;
      widths[i] = w;
      if (w > width) width = w;
      row += Math.floor(exact) + Math.round(gap * snap);
      continue;
    }
    const h = sizes[i].heightTwip * cssPerTwip;
    const w = sizes[i].widthTwip * cssPerTwip;
    tops[i] = y;
    heights[i] = h;
    widths[i] = w;
    if (w > width) width = w;
    y += h + gap;
  }
  const docHeight =
    count === 0 ? 0 : snap ? tops[count - 1] + heights[count - 1] : y - gap;
  const height = Math.min(docHeight, maxScroll);
  return {
    count,
    gap,
    tops,
    heights,
    widths,
    width,
    docHeight,
    height,
    scale: height > 0 ? docHeight / height : 1,
  };
}

function buildPageGrid(sizes: ArrayLike<PageSize>, cssPerTwip: number, gap: number, maxScroll: number, rowWidth: number): PageBand {
  const count = sizes.length;
  const tops = new Float64Array(count);
  const heights = new Float64Array(count);
  const widths = new Float64Array(count);
  const lefts = new Float64Array(count);
  const rows: { start: number; end: number; width: number }[] = [];
  let start = 0;
  let x = 0;
  let rowHeight = 0;
  let y = 0;
  let width = 0;
  for (let i = 0; i < count; i++) {
    const w = sizes[i].widthTwip * cssPerTwip;
    const h = sizes[i].heightTwip * cssPerTwip;
    widths[i] = w;
    heights[i] = h;
    if (i > start && x + w > rowWidth) {
      rows.push({ start, end: i, width: x - gap });
      width = Math.max(width, x - gap);
      y += rowHeight + gap;
      start = i;
      x = 0;
      rowHeight = 0;
    }
    lefts[i] = x;
    tops[i] = y;
    x += w + gap;
    rowHeight = Math.max(rowHeight, h);
  }
  rows.push({ start, end: count, width: x - gap });
  width = Math.max(width, x - gap);
  for (const row of rows) {
    const shift = Math.round((width - row.width) / 2);
    for (let i = row.start; i < row.end; i++) lefts[i] = Math.round(lefts[i] + shift);
  }
  const docHeight = count === 0 ? 0 : y + rowHeight;
  const height = Math.min(docHeight, maxScroll);
  return {
    count,
    gap,
    tops,
    heights,
    widths,
    lefts,
    columns: rows.reduce((most, row) => Math.max(most, row.end - row.start), 0),
    width,
    docHeight,
    height,
    scale: height > 0 ? docHeight / height : 1,
  };
}

function scrollTravel(band: PageBand, viewportHeight: number): number {
  return Math.max(0, band.height - viewportHeight);
}

function docTravel(band: PageBand, viewportHeight: number): number {
  return Math.max(0, band.docHeight - viewportHeight);
}

export function scrollToDoc(band: PageBand, viewportHeight: number, scrollLocal: number): { docY: number; offset: number } {
  const travel = scrollTravel(band, viewportHeight);
  const s = Math.max(0, Math.min(travel, scrollLocal));
  if (travel === 0) return { docY: 0, offset: 0 };
  if (band.docHeight <= band.height) return { docY: s, offset: 0 };
  const docY = (s / travel) * docTravel(band, viewportHeight);
  return { docY, offset: s - docY };
}

export function docToScroll(band: PageBand, viewportHeight: number, docY: number): number {
  const travel = scrollTravel(band, viewportHeight);
  const doc = docTravel(band, viewportHeight);
  if (travel === 0 || doc === 0) return 0;
  const d = Math.max(0, Math.min(doc, docY));
  if (band.docHeight <= band.height) return d;
  return (d / doc) * travel;
}

export function pageRangeAt(band: PageBand, top: number, bottom: number): { first: number; last: number } {
  if (band.count === 0) return { first: 0, last: -1 };
  const first = pageIndexAtDocY(band, top);
  let last = first;
  while (last + 1 < band.count && band.tops[last + 1] <= bottom) last += 1;
  return { first, last };
}

export function pageClientRect(bandRect: { left: number; top: number }, band: PageBand, index: number, offset: number): PageClientRect {
  const width = band.widths[index];
  const height = band.heights[index];
  const left = bandRect.left + pageBandLeft(band, index);
  const top = bandRect.top + offset + band.tops[index];
  return { left, top, width, height, right: left + width, bottom: top + height, x: left, y: top };
}

export function pageIndexAtDocY(band: PageBand, docY: number): number {
  if (band.count === 0) return 0;
  let lo = 0;
  let hi = band.count - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (band.tops[mid] <= docY) lo = mid;
    else hi = mid - 1;
  }
  while (lo > 0 && band.tops[lo - 1] === band.tops[lo]) lo -= 1;
  return lo;
}
