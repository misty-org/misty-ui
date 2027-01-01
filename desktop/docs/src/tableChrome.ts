// SPDX-License-Identifier: Apache-2.0

import type { WasmDocument } from "../pkg/misty_docs_wasm";
import { armTableBoundary } from "./tableChromeZones";
import type { TableBoundary, TableChromeEdge, TableChromePayload, TableChromeTable } from "./tableChromeZones";
import { INSIDE_PX, TARGET_PX } from "./tableGutterZones";

export interface TableChromePage {
  pageNumber: number;
  overlay?: HTMLElement | null;
}

export type TableCellRect = Int32Array | readonly number[];

export interface TableChromeDeps {
  doc(): WasmDocument | null;
  pointToTwip(page: TableChromePage, event: PointerEvent): { x: number; y: number };
  scaleOf(page: TableChromePage): { sx: number; sy: number };
  state(): { editsBlocked: boolean; geometryBlocked: boolean };
  runEdit(fn: () => unknown, options?: { gate?: boolean; keepSelection?: boolean }): unknown;
  status(text: string, kind?: string): void;
  t(key: string, params?: Record<string, string | number>): string;
  repaint(): void;
}

interface TableChromeDrag {
  kind: "row" | "column";
  page: TableChromePage;
  guide: HTMLDivElement;
  anchor: string;
  index: number;
  outer: boolean;
  startExtent: number;
  neighbourExtent: number | null;
  startClient: number;
  delta: number;
}

export const BOUNDARY_TOLERANCE_PX = TARGET_PX / 2;

export const TOUCH_PILL_PX = 24;

export const KEYBOARD_STEP_TWIPS = 36;

const COMMIT_DEAD_ZONE_TWIPS = 8;

const MIN_BAND_TWIPS = 72;

export function createTableChrome(host: TableChromeDeps) {
  let cache = new Map<number, TableChromeTable[]>();
  let drag: TableChromeDrag | null = null;
  let touchTable: { pageNumber: number; table: string } | null = null;

  function chromeOf(page: TableChromePage | null | undefined): TableChromeTable[] {
    const number = page?.pageNumber;
    if (!number) return [];
    const hit = cache.get(number);
    if (hit) return hit;
    const doc = host.doc();
    if (!doc?.tableChromeOnPage) return [];
    let tables: TableChromeTable[] = [];
    try {
      tables = (JSON.parse(doc.tableChromeOnPage(number)) as TableChromePayload | null)?.tables ?? [];
    } catch {
      tables = [];
    }
    cache.set(number, tables);
    return tables;
  }

  function probeOf(page: TableChromePage, event: PointerEvent) {
    const { x, y } = host.pointToTwip(page, event);
    const { sx, sy } = host.scaleOf(page);
    const armed = !!touchTable && touchTable.pageNumber === page?.pageNumber;
    const px =
      event?.pointerType === "touch" && armed ? TOUCH_PILL_PX / 2 : BOUNDARY_TOLERANCE_PX;
    return { x, y, tolX: px / (sx || 1), tolY: px / (sy || 1), inset: INSIDE_PX / (sx || 1) };
  }

  return {
    invalidate() {
      cache = new Map<number, TableChromeTable[]>();
      if (drag && !drag.guide.isConnected) drag.page.overlay?.appendChild(drag.guide);
    },

    chromeOf(page: TableChromePage | null | undefined) {
      return chromeOf(page);
    },

    at(page: TableChromePage, event: PointerEvent) {
      const { x, y, tolX, tolY, inset } = probeOf(page, event);
      return armTableBoundary(chromeOf(page), x, y, tolX, tolY, host.state(), inset);
    },

    targetKind(page: TableChromePage, event: PointerEvent): string {
      return this.at(page, event).boundary?.kind ?? "";
    },

    dragKind(): string {
      if (!drag) return "";
      return drag.kind === "row" ? "table-row" : "table-column";
    },

    dragging() {
      return !!drag;
    },

    tryBeginDrag(page: TableChromePage, event: PointerEvent): boolean {
      const { boundary, refusal } = this.at(page, event);
      if (!boundary) {
        if (refusal) host.status(host.t(refusal), "warn");
        return false;
      }
      const guide = document.createElement("div");
      guide.className =
        boundary.kind === "row" ? "table-row-resize-preview" : "table-col-resize-preview";
      const { sx, sy } = host.scaleOf(page);
      if (boundary.kind === "row") {
        guide.style.left = `${boundary.x * sx}px`;
        guide.style.top = `${boundary.y * sy}px`;
        guide.style.width = `${boundary.w * sx}px`;
      } else {
        guide.style.left = `${boundary.x * sx}px`;
        guide.style.top = `${boundary.y * sy}px`;
        guide.style.height = `${boundary.h * sy}px`;
      }
      page.overlay!.appendChild(guide);
      drag = {
        kind: boundary.kind,
        page,
        guide,
        anchor: boundary.anchor,
        index: boundary.i,
        outer: boundary.outer,
        startExtent: boundary.kind === "row" ? boundary.height : boundary.width,
        neighbourExtent: neighbourExtentOf(boundary),
        startClient: boundary.kind === "row" ? event.clientY : event.clientX,
        delta: 0,
      };
      (event.currentTarget as Element | null)?.setPointerCapture?.(event.pointerId);
      event.preventDefault();
      event.stopPropagation();
      return true;
    },

    moveDrag(event: PointerEvent) {
      if (!drag) return;
      const { sx, sy } = host.scaleOf(drag.page);
      const scale = drag.kind === "row" ? sy : sx;
      const raw = ((drag.kind === "row" ? event.clientY : event.clientX) - drag.startClient) /
        (scale || 1);
      drag.delta = clampDelta(Math.round(raw), drag);
      const px = drag.delta * scale;
      drag.guide.style.transform =
        drag.kind === "row" ? `translateY(${px}px)` : `translateX(${px}px)`;
      event.preventDefault();
    },

    finishDrag(event?: PointerEvent): boolean {
      if (!drag) return false;
      const gesture = drag;
      drag = null;
      gesture.guide.remove();
      event?.preventDefault?.();
      if (Math.abs(gesture.delta) < COMMIT_DEAD_ZONE_TWIPS) {
        host.repaint();
        return true;
      }
      const doc = host.doc()!;
      if (gesture.kind === "row") {
        const height = Math.max(MIN_BAND_TWIPS, gesture.startExtent + gesture.delta);
        host.runEdit(() => doc.setTableRowHeight(gesture.anchor, height, "atLeast"), {
          gate: true,
          keepSelection: true,
        });
        host.status(host.t("table.rowHeightSet", { size: inches(height) }));
      } else {
        const mode = gesture.outer ? "table" : "border";
        host.runEdit(
          () => doc.moveTableColumnBoundary(gesture.anchor, gesture.index, gesture.delta, mode),
          { gate: true, keepSelection: true },
        );
        host.status(
          host.t("table.columnWidthSet", { size: inches(gesture.startExtent + gesture.delta) }),
        );
      }
      return true;
    },

    cancelDrag() {
      if (!drag) return;
      drag.guide.remove();
      drag = null;
    },

    stepCaretBand(
      caretNode: string | null | undefined,
      pages: ReadonlyArray<TableChromePage | undefined>,
      axis: string,
      sign: number,
    ): boolean {
      const doc = host.doc();
      if (!doc || !caretNode) return false;
      const cell = doc.cellRect(caretNode);
      if (cell.length < 5) {
        host.status(host.t("table.reason.caretOutsideTable"), "warn");
        return true;
      }
      const page = pages[cell[0] - 1];
      return page ? this.stepFromCaret(page, caretNode, cell, axis, sign) : false;
    },

    stepFromCaret(
      page: TableChromePage,
      caretNode: string | null | undefined,
      cellRect: TableCellRect,
      axis: string,
      sign: number,
    ): boolean {
      const doc = host.doc();
      if (!doc || !caretNode) return false;
      const band = bandOfCell(chromeOf(page), cellRect, axis);
      if (!band) return false;
      if (host.state().geometryBlocked) {
        host.status(host.t("table.reason.notTracked"), "warn");
        return true;
      }
      const step = KEYBOARD_STEP_TWIPS * sign;
      if (axis === "row") {
        const height = Math.max(MIN_BAND_TWIPS, band.edge.height + step);
        host.runEdit(() => doc.setTableRowHeight(caretNode, height, "atLeast"), { gate: true, keepSelection: true });
        host.status(host.t("table.rowHeightSet", { size: inches(height) }));
      } else {
        const mode = band.edge.outer ? "table" : "border";
        host.runEdit(() => doc.moveTableColumnBoundary(caretNode, band.edge.i, step, mode), {
          gate: true,
          keepSelection: true,
        });
        host.status(host.t("table.columnWidthSet", { size: inches(band.edge.width + step) }));
      }
      return true;
    },

    noteTouch(page: TableChromePage, event: PointerEvent): boolean {
      if (event.pointerType !== "touch") {
        if (touchTable) {
          touchTable = null;
          return false;
        }
        return false;
      }
      const { x, y } = probeOf(page, event);
      const table = chromeOf(page).find(
        (t) => x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h,
      );
      touchTable = table ? { pageNumber: page.pageNumber, table: table.node } : null;
      return !!table;
    },

    clearTouch() {
      touchTable = null;
    },

    paintCaretColumnHandles(pages: ReadonlyArray<TableChromePage | undefined>, cellRect: TableCellRect | null | undefined) {
      if (host.state().geometryBlocked) return;
      if (!cellRect || cellRect.length < 5) return;
      const [number, x, y] = cellRect;
      const page = pages[number - 1];
      if (!page?.overlay) return;
      const table = chromeOf(page).find(
        (t) => x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + t.h,
      );
      if (!table) return;
      const { sx, sy } = host.scaleOf(page);
      const edges = table.colEdges ?? [];
      for (const [index, edge] of edges.entries()) {
        if (edge.outer) continue;
        const el = document.createElement("div");
        el.className = "table-col-resize-handle";
        el.dataset.col = String(edge.i);
        const shorter = Math.min(edge.width, edges[index + 1]?.width ?? Infinity);
        const half = Math.min(BOUNDARY_TOLERANCE_PX, shorter * 0.2 * sx);
        el.style.width = `${half * 2}px`;
        el.style.marginLeft = `${-half}px`;
        el.style.left = `${edge.x * sx}px`;
        el.style.top = `${edge.y * sy}px`;
        el.style.height = `${edge.h * sy}px`;
        el.addEventListener("pointerdown", (event) => this.tryBeginDrag(page, event));
        page.overlay!.appendChild(el);
      }
    },

    paintTouchPills(pages: ReadonlyArray<TableChromePage | undefined>) {
      if (!touchTable) return;
      if (host.state().geometryBlocked) return;
      const page = pages[touchTable.pageNumber - 1];
      if (!page?.overlay) return;
      const table = chromeOf(page).find((t) => t.node === touchTable!.table);
      if (!table) return;
      const { sx, sy } = host.scaleOf(page);
      const pill = (
        className: string,
        left: number,
        top: number,
        width: number,
        height: number,
        dataset: Record<string, string>,
      ) => {
        const el = document.createElement("div");
        el.className = className;
        el.style.left = `${left}px`;
        el.style.top = `${top}px`;
        el.style.width = `${width}px`;
        el.style.height = `${height}px`;
        Object.assign(el.dataset, dataset);
        page.overlay!.appendChild(el);
      };
      for (const edge of table.rowEdges ?? []) {
        if (edge.outer) continue;
        pill(
          "table-row-touch-pill",
          edge.x * sx,
          edge.y * sy - TOUCH_PILL_PX / 2,
          Math.max(TOUCH_PILL_PX, edge.w * sx),
          TOUCH_PILL_PX,
          { tableRow: String(edge.i) },
        );
      }
      for (const edge of table.colEdges ?? []) {
        if (edge.outer) continue;
        pill(
          "table-col-touch-pill",
          edge.x * sx - TOUCH_PILL_PX / 2,
          edge.y * sy,
          TOUCH_PILL_PX,
          Math.max(TOUCH_PILL_PX, edge.h * sy),
          { tableColumn: String(edge.i) },
        );
      }
    },
  };
}

function neighbourExtentOf(boundary: TableBoundary): number | null {
  if (boundary.outer) return null;
  const edges = boundary.kind === "row" ? boundary.table.rowEdges : boundary.table.colEdges;
  const next = (edges ?? []).find((edge) => edge.i === boundary.i + 1);
  if (!next) return null;
  return boundary.kind === "row" ? next.height : next.width;
}

function clampDelta(delta: number, gesture: TableChromeDrag): number {
  const low = MIN_BAND_TWIPS - gesture.startExtent;
  let clamped = Math.max(delta, low);
  if (gesture.kind === "column" && gesture.neighbourExtent !== null) {
    clamped = Math.min(clamped, gesture.neighbourExtent - MIN_BAND_TWIPS);
  }
  return clamped;
}

function bandOfCell(
  tables: readonly TableChromeTable[],
  cellRect: TableCellRect | null | undefined,
  axis: string,
): { table: TableChromeTable; edge: TableChromeEdge } | null {
  if (!cellRect || cellRect.length < 5) return null;
  const [, x, y, w, h] = cellRect;
  const cx = x + w / 2;
  const cy = y + h / 2;
  for (const table of tables) {
    if (cx < table.x || cx > table.x + table.w) continue;
    if (cy < table.y || cy > table.y + table.h) continue;
    const edges = axis === "row" ? table.rowEdges : table.colEdges;
    for (const edge of edges ?? []) {
      const end = axis === "row" ? edge.y : edge.x;
      const start = end - (axis === "row" ? edge.height : edge.width);
      const at = axis === "row" ? cy : cx;
      if (at >= start && at <= end) return { table, edge };
    }
  }
  return null;
}

function inches(twips: number): string {
  return (twips / 1440).toFixed(2);
}

