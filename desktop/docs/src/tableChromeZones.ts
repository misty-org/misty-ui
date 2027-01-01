// SPDX-License-Identifier: Apache-2.0

export interface TableChromeEdge {
  i: number;
  x: number;
  y: number;
  w: number;
  h: number;
  width: number;
  height: number;
  outer: boolean;
  anchor: string;
}

export interface TableChromeTable {
  node: string;
  regular: boolean;
  draggableColumns?: number[];
  rows: number;
  columns: number;
  x: number;
  y: number;
  w: number;
  h: number;
  clearAbove?: number;
  clearBefore?: number;
  colEdges?: TableChromeEdge[];
  rowEdges?: TableChromeEdge[];
}

export interface TableChromePayload {
  tables?: TableChromeTable[];
}

export type TableBoundary = TableChromeEdge & { kind: "row" | "column"; table: TableChromeTable };

export interface TableBoundaryMode {
  editsBlocked?: boolean;
  geometryBlocked?: boolean;
}

export interface ArmedTableBoundary {
  boundary: TableBoundary | null;
  refusal: string;
}

function within(v: number, lo: number, hi: number, tol: number): boolean {
  return v >= lo - tol && v <= hi + tol;
}

const MAX_BAND_SHARE = 0.2;

function clampedTolerance(edges: readonly TableChromeEdge[], index: number, tol: number, extent: "width" | "height"): number {
  const before = edges[index]?.[extent];
  const after = edges[index + 1]?.[extent];
  const shorter = Math.min(before ?? Infinity, after ?? Infinity);
  if (!Number.isFinite(shorter) || shorter <= 0) return tol;
  return Math.min(tol, shorter * MAX_BAND_SHARE);
}

export function boundaryAt(
  tables: readonly TableChromeTable[] | null | undefined,
  x: number,
  y: number,
  tolX: number,
  tolY: number,
  inset = 0,
): TableBoundary | null {
  for (const table of tables ?? []) {
    if (!within(x, table.x, table.x + table.w, tolX)) continue;
    if (!within(y, table.y, table.y + table.h, tolY)) continue;
    const rowEdges = table.rowEdges ?? [];
    for (const [index, edge] of rowEdges.entries()) {
      if (Math.abs(y - edge.y) > clampedTolerance(rowEdges, index, tolY, "height")) continue;
      if (x < edge.x + inset || x > edge.x + edge.w + tolX) continue;
      return { kind: "row" as const, table, ...edge };
    }
    const colEdges = table.colEdges ?? [];
    for (const [index, edge] of colEdges.entries()) {
      if (Math.abs(x - edge.x) > clampedTolerance(colEdges, index, tolX, "width")) continue;
      if (y < edge.y + inset || y > edge.y + edge.h + tolY) continue;
      return { kind: "column" as const, table, ...edge };
    }
  }
  return null;
}

export function armTableBoundary(
  tables: readonly TableChromeTable[] | null | undefined,
  x: number,
  y: number,
  tolX: number,
  tolY: number,
  mode: TableBoundaryMode = {},
  inset = 0,
): ArmedTableBoundary {
  const boundary = boundaryAt(tables, x, y, tolX, tolY, inset);
  if (!boundary) return { boundary: null, refusal: "" };
  if (mode.editsBlocked) return { boundary: null, refusal: "" };
  if (mode.geometryBlocked) return { boundary: null, refusal: "table.reason.notTracked" };
  return { boundary, refusal: "" };
}
