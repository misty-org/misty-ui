// SPDX-License-Identifier: Apache-2.0

import type { TableChromeTable } from "./tableChromeZones";

export type GutterAxis = "row" | "column";

export type GutterTable = TableChromeTable;

export interface GutterBand {
  i: number;
  start: number;
  end: number;
  extent: number;
  anchor: string;
}

export interface GutterRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface GutterLanes {
  strip: GutterRect;
  insert: GutterRect | null;
  shared: boolean;
  short?: boolean;
}

export interface GutterTarget {
  kind: "insert" | "strip";
  axis: GutterAxis;
  table: GutterTable;
  index: number;
  band: GutterBand;
  anchor: string;
  after: boolean;
  at: number;
  strip: GutterRect;
  disc?: GutterRect;
}

export interface GutterSticky {
  table: string;
  axis: GutterAxis;
  index: number;
  disc: GutterRect;
}

export interface GutterOpts {
  targetX: number;
  targetY: number;
  insideX?: number;
  insideY?: number;
  sticky?: GutterSticky | null;
}

export interface GutterMode {
  editsBlocked?: boolean;
  geometryBlocked?: boolean;
}

export const TARGET_PX = 24;

export const COARSE_TARGET_PX = 44;

export const INSIDE_PX = 3;

export function targetPxFor(pointerType: string | undefined): number {
  return pointerType === "touch" ? COARSE_TARGET_PX : TARGET_PX;
}

const MAX_BAND_SHARE = 0.2;

export function tableBands(table: GutterTable | null | undefined, axis: GutterAxis): GutterBand[] {
  const edges = (axis === "row" ? table?.rowEdges : table?.colEdges) ?? [];
  const extentKey: "height" | "width" = axis === "row" ? "height" : "width";
  const endKey: "y" | "x" = axis === "row" ? "y" : "x";
  const out: GutterBand[] = [];
  for (const edge of edges) {
    const extent = edge[extentKey] ?? 0;
    if (extent <= 0) continue;
    out.push({
      i: edge.i,
      start: edge[endKey] - extent,
      end: edge[endKey],
      extent,
      anchor: edge.anchor,
    });
  }
  return out;
}
export function gutterLanes(
  table: GutterTable | null | undefined,
  axis: GutterAxis,
  target: number,
  inside = 0,
): GutterLanes | null {
  if (!table || !(target > 0)) return null;
  const row = axis === "row";
  const reachInto = (band: GutterAxis): number => {
    const leading = tableBands(table, band)[0]?.extent;
    return Number.isFinite(leading) && leading > 0 ? Math.min(inside, leading * MAX_BAND_SHARE) : inside;
  };
  const reach = reachInto(row ? "column" : "row");
  const corner = row ? 0 : reachInto("column");
  const border = row ? table.x : table.y;
  const free = Math.max(0, (row ? table.clearBefore : table.clearAbove) ?? border);
  const stripOut = target - reach;
  const across = (lo: number, hi: number): GutterRect =>
    row
      ? { x: lo, y: table.y, w: hi - lo, h: table.h }
      : { x: table.x + corner, y: lo, w: table.w - corner, h: hi - lo };
  if (free < stripOut) {
    if (free + reach <= 0) return null;
    const strip = across(border - free, border + reach);
    return { strip, insert: null, shared: free + reach >= (target * 2) / 3, short: true };
  }
  const strip = across(border - stripOut, border + reach);
  const fits = free >= stripOut + target;
  const insert = fits ? across(border - stripOut - target, border - stripOut) : null;
  return { strip, insert, shared: !fits };
}

export function stripRect(
  table: GutterTable | null | undefined,
  axis: GutterAxis,
  target: number,
  inside = 0,
): GutterRect | null {
  return gutterLanes(table, axis, target, inside)?.strip ?? null;
}

export function dropBoundaryAt(
  bands: ReadonlyArray<{ start: number; end: number }> | null | undefined,
  along: number,
): number {
  if (!bands?.length) return 0;
  for (let i = 0; i < bands.length; i++) {
    const band = bands[i];
    if (along < (band.start + band.end) / 2) return i;
    if (along < band.end) return i + 1;
  }
  return bands.length;
}

export function moveTargetIndex(from: number, boundary: number): number {
  return boundary > from ? boundary - 1 : boundary;
}
function inBand(v: number, lo: number, hi: number): boolean {
  return v >= lo && v < hi;
}

function inRect(rect: GutterRect | null | undefined, x: number, y: number): boolean {
  return !!rect && x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

function boundaryAtIndex(bands: GutterBand[], k: number): number {
  return k === bands.length ? bands[k - 1].end : bands[k].start;
}

function insertTarget(
  table: GutterTable,
  axis: GutterAxis,
  bands: GutterBand[],
  k: number,
  lane: GutterRect,
  target: number,
  strip: GutterRect,
): GutterTarget {
  const at = boundaryAtIndex(bands, k);
  const after = k > 0;
  const band = after ? bands[k - 1] : bands[0];
  const half = target / 2;
  const disc: GutterRect =
    axis === "row"
      ? { x: lane.x, y: at - half, w: lane.w, h: target }
      : { x: at - half, y: lane.y, w: target, h: lane.h };
  return { kind: "insert" as const, axis, table, index: k, band, anchor: band.anchor, after, at, strip, disc };
}

export function gutterAt(
  tables: GutterTable[] | null | undefined,
  x: number,
  y: number,
  opts: GutterOpts,
): GutterTarget | null {
  const sticky = opts.sticky;
  if (sticky && inRect(sticky.disc, x, y)) {
    const table = (tables ?? []).find((t) => t.node === sticky.table);
    const bands = table ? tableBands(table, sticky.axis) : [];
    const target = sticky.axis === "row" ? opts.targetX : opts.targetY;
    const inside = (sticky.axis === "row" ? opts.insideX : opts.insideY) ?? 0;
    const lanes = table ? gutterLanes(table, sticky.axis, target, inside) : null;
    if (table && lanes && bands.length && sticky.index <= bands.length) {
      const hit = insertTarget(table, sticky.axis, bands, sticky.index, sticky.disc, target, lanes.strip);
      hit.disc = sticky.disc;
      return hit;
    }
  }
  for (const table of tables ?? []) {
    for (const axis of ["row", "column"] as const) {
      const row = axis === "row";
      const across = row ? x : y;
      const along = row ? y : x;
      const target = row ? opts.targetX : opts.targetY;
      const lanes = gutterLanes(table, axis, target, (row ? opts.insideX : opts.insideY) ?? 0);
      if (!lanes) continue;
      const bands = tableBands(table, axis);
      if (!bands.length) continue;
      const { strip, insert } = lanes;
      const lo = (rect: GutterRect): number => (row ? rect.x : rect.y);
      const hi = (rect: GutterRect): number => lo(rect) + (row ? rect.w : rect.h);
      let k = 0;
      for (let i = 1; i <= bands.length; i++) {
        const closer = Math.abs(along - boundaryAtIndex(bands, i));
        if (closer < Math.abs(along - boundaryAtIndex(bands, k))) k = i;
      }
      const near = Math.abs(along - boundaryAtIndex(bands, k)) <= target / 2;
      if (insert && across >= lo(insert) && across < hi(insert)) {
        if (near) return insertTarget(table, axis, bands, k, insert, target, strip);
        continue;
      }
      if (across < lo(strip) || across >= hi(strip)) continue;
      if (along < bands[0].start || along > bands[bands.length - 1].end) continue;
      if (lanes.shared && near) {
        const shortest = Math.min(bands[k - 1]?.extent ?? Infinity, bands[k]?.extent ?? Infinity);
        if (shortest >= 2 * target) return insertTarget(table, axis, bands, k, strip, target, strip);
      }
      const band = bands.find((b) => inBand(along, b.start, b.end)) ?? bands[bands.length - 1];
      return {
        kind: "strip" as const,
        axis,
        table,
        index: band.i,
        band,
        anchor: band.anchor,
        after: false,
        at: band.start,
        strip,
      };
    }
  }
  return null;
}

export function armTableGutter(
  tables: GutterTable[] | null | undefined,
  x: number,
  y: number,
  opts: GutterOpts,
  mode: GutterMode = {},
): { target: GutterTarget | null; refusal: string } {
  const target = gutterAt(tables, x, y, opts);
  if (!target) return { target: null, refusal: "" };
  if (target.kind === "strip") return { target, refusal: "" };
  if (mode.editsBlocked) return { target: null, refusal: "" };
  if (mode.geometryBlocked) return { target: null, refusal: "table.reason.notTracked" };
  return { target, refusal: "" };
}
