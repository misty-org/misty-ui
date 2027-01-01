// SPDX-License-Identifier: Apache-2.0

import {
  INSIDE_PX,
  armTableGutter,
  dropBoundaryAt,
  moveTargetIndex,
  stripRect,
  tableBands,
  targetPxFor,
} from "./tableGutterZones";
import type { GutterAxis, GutterBand, GutterTable, GutterTarget } from "./tableGutterZones";
import type { WasmDocument } from "../pkg/misty_docs_wasm";
import { editorSignal } from "./domRoot";

export interface TableGutterPage {
  pageNumber: number;
  overlay?: HTMLElement | null;
}

export interface TableGutterPointer {
  clientX: number;
  clientY: number;
  pointerType?: string;
}

export interface TableGutterScale {
  sx: number;
  sy: number;
  rect?: { left: number; right: number; top: number; bottom: number } | null;
}

export interface TableGutterSelection {
  mode: string;
  table: string;
}

export interface TableGutterGridRect {
  firstRow: number;
  lastRow: number;
  firstColumn: number;
  lastColumn: number;
}

export interface TableGutterRange {
  selectMode(anchor: string, mode: string): string;
  announce(): void;
  endpointOf(anchor: string, mode: string, end: "first" | "last"): unknown;
  set(first: unknown, last: unknown, mode: string): void;
  descriptor(): TableGutterSelection | null;
  gridRect(): TableGutterGridRect | null;
  rects(): number[] | Int32Array;
  clear(): void;
}

export interface TableGutterHost {
  doc(): WasmDocument | null;
  chromeOf(page: TableGutterPage): GutterTable[];
  pointToTwip(page: TableGutterPage, event: TableGutterPointer): { x: number; y: number };
  scaleOf(page: TableGutterPage): TableGutterScale;
  pageFromClientPoint(clientX: number, clientY: number): TableGutterPage | null;
  state(): { editsBlocked: boolean; geometryBlocked: boolean };
  range: TableGutterRange;
  runEdit(fn: () => unknown, options?: { gate?: boolean }): unknown;
  pages(): TableGutterPage[];
  status(text: string, kind?: string): void;
  t(key: string, params?: Record<string, string | number>): string;
  repaint(): void;
  repaintOverlay(): void;
}

interface TableGutterArmed {
  key: string;
  page: TableGutterPage;
  tableNode: string;
  target: GutterTarget | null;
  touch: boolean;
  sx: number;
}

interface TableGutterSelectDrag {
  kind: "select";
  page: TableGutterPage;
  axis: GutterAxis;
  anchor: string;
  tableNode: string;
  index: number;
  startIndex: number;
  moved: boolean;
}

interface TableGutterMoveDrag {
  kind: "move";
  page: TableGutterPage;
  axis: GutterAxis;
  anchor: string;
  tableNode: string;
  pageOrigin: number;
  from: number;
  boundary: number;
  moved: boolean;
}

interface TableGutterSpan {
  lo: number;
  hi: number;
}

const EDGE_PX = 3;

const AXIS = Object.freeze({
  row: { strip: "table-row-strip", mode: "row" },
  column: { strip: "table-column-strip", mode: "column" },
});

export function createTableGutter(host: TableGutterHost) {
  let armed: TableGutterArmed | null = null;
  let drag: TableGutterSelectDrag | TableGutterMoveDrag | null = null;
  let owned: HTMLDivElement[] = [];
  let last: TableGutterPointer | null = null;

  function optsOf(page: TableGutterPage, pointerType: string | undefined) {
    const { sx, sy } = host.scaleOf(page);
    const px = targetPxFor(pointerType);
    return {
      targetX: px / (sx || 1),
      targetY: px / (sy || 1),
      insideX: INSIDE_PX / (sx || 1),
      insideY: INSIDE_PX / (sy || 1),
      sticky: stickyDisc(page),
    };
  }

  function stickyDisc(page: TableGutterPage) {
    const target = armed?.target;
    if (target?.kind !== "insert" || !target.disc) return null;
    if (armed!.page?.pageNumber !== page?.pageNumber) return null;
    return { table: armed!.tableNode, axis: target.axis, index: target.index, disc: target.disc };
  }

  function probe(page: TableGutterPage | null, event: TableGutterPointer) {
    if (!page) return { target: null, refusal: "" };
    const { x, y } = host.pointToTwip(page, event);
    return armTableGutter(
      host.chromeOf(page),
      x,
      y,
      optsOf(page, event?.pointerType),
      host.state(),
    );
  }

  function resolve(page: TableGutterPage, event: TableGutterPointer): TableGutterArmed | null {
    const inside = tableUnder(page, event);
    const found = probe(page, event).target;
    const target = !inside || inside.node === found?.table.node ? found : null;
    const tableNode = inside?.node ?? target?.table.node ?? "";
    if (!tableNode) return null;
    const coarse = event?.pointerType === "touch";
    const key = `${keyOf(page?.pageNumber, tableNode, target)}${coarse ? "/t" : ""}`;
    return { key, page, tableNode, target, touch: coarse, sx: host.scaleOf(page).sx };
  }

  function replace() {
    if (!armed || drag || !last) return false;
    const page = host.pageFromClientPoint(last.clientX, last.clientY);
    const rect = page ? host.scaleOf(page).rect : null;
    const over =
      rect &&
      last.clientX >= rect.left &&
      last.clientX <= rect.right &&
      last.clientY >= rect.top &&
      last.clientY <= rect.bottom;
    const next = over && page ? resolve(page, last) : null;
    if ((next?.key ?? "") === armed.key && next?.sx === armed.sx) return false;
    armed = next;
    return true;
  }

  function tableUnder(page: TableGutterPage | null, event: TableGutterPointer) {
    if (!page) return null;
    const { x, y } = host.pointToTwip(page, event);
    return (
      host.chromeOf(page).find((t) => x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + t.h) ??
      null
    );
  }

  function keyOf(pageNumber: number | undefined, tableNode: string, target: GutterTarget | null) {
    if (!tableNode) return "";
    return [pageNumber, tableNode, target?.axis ?? "", target?.kind ?? "", target?.index ?? ""].join(
      "/",
    );
  }

  function leadingSpan(table: GutterTable, axis: GutterAxis): TableGutterSpan {
    return axis === "row"
      ? { lo: table.y, hi: table.y + table.h }
      : { lo: table.x, hi: table.x + table.w };
  }

  function edge(
    page: TableGutterPage,
    table: GutterTable,
    axis: GutterAxis,
    className: string,
    span: TableGutterSpan,
    sx: number,
    sy: number,
  ) {
    const rowAxis = axis === "row";
    const half = EDGE_PX / 2;
    return child(
      page,
      className,
      rowAxis ? table.x * sx - half : span.lo * sx,
      rowAxis ? span.lo * sy : table.y * sy - half,
      rowAxis ? EDGE_PX : (span.hi - span.lo) * sx,
      rowAxis ? (span.hi - span.lo) * sy : EDGE_PX,
    );
  }

  function child(page: TableGutterPage, className: string, left: number, top: number, width: number, height: number) {
    const el = document.createElement("div");
    el.className = className;
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
    el.style.width = `${width}px`;
    el.style.height = `${height}px`;
    page.overlay!.appendChild(el);
    owned.push(el);
    return el;
  }

  const layer = {
    clear() {
      if (!armed) return false;
      armed = null;
      for (const el of owned) el.remove();
      owned = [];
      return true;
    },

    dragging() {
      return !!drag;
    },

    moveBand(node: string, axis: GutterAxis, sign: number) {
      if (!node) return false;
      const grid = gridAt(node);
      const from = axis === "row" ? grid?.row : grid?.column;
      if (from == null) {
        host.status(host.t("table.reason.caretOutsideTable"), "warn");
        return true;
      }
      void commitReorder({ axis, anchor: node, from }, from + sign);
      return true;
    },

    dragKind() {
      if (!drag) return "";
      return drag.kind === "move" ? "table-strip-move" : "table-strip-select";
    },

    targetKind(page: TableGutterPage | null, event: TableGutterPointer) {
      const target = armedTargetAt(page, event);
      if (!target) return "";
      return target.kind === "insert" ? "insert" : target.axis;
    },

    hover(page: TableGutterPage | null, event: TableGutterPointer) {
      if (event) {
        last = { clientX: event.clientX, clientY: event.clientY, pointerType: event.pointerType };
      }
      const next = page ? resolve(page, event) : null;
      if ((next?.key ?? "") === (armed?.key ?? "")) return !!armed?.target;
      armed = next;
      this.paint(host.pages());
      return !!next?.target;
    },

    refresh() {
      if (!replace()) return false;
      this.paint(host.pages());
      return true;
    },

    tryBeginDrag(page: TableGutterPage, event: PointerEvent) {
      const arm = () => {
        if (event.pointerType === "touch") this.hover(page, event);
        return false;
      };
      const inside = tableUnder(page, event);
      if (!armed?.tableNode || (inside && inside.node !== armed.tableNode)) return arm();
      const { target, refusal } = probe(page, event);
      if (!target || target.table.node !== armed.tableNode) {
        if (refusal) host.status(host.t(refusal), "warn");
        return inside ? arm() : false;
      }
      event.preventDefault();
      event.stopPropagation();
      if (target.kind === "insert") {
        void commitInsert(target);
        return true;
      }
      const reorder = beginReorder(page, target);
      if (reorder) {
        drag = reorder;
        (event.currentTarget as Element | null)?.setPointerCapture?.(event.pointerId);
        host.repaintOverlay();
        return true;
      }
      const mode = AXIS[target.axis].mode;
      const reason = host.range.selectMode(target.anchor, mode);
      if (reason) {
        host.status(host.t(reason), "warn");
        return true;
      }
      drag = {
        kind: "select" as const,
        page,
        axis: target.axis,
        anchor: target.anchor,
        tableNode: target.table.node,
        index: target.index,
        startIndex: target.index,
        moved: false,
      };
      (event.currentTarget as Element | null)?.setPointerCapture?.(event.pointerId);
      host.range.announce();
      host.repaint();
      return true;
    },

    moveDrag(event: PointerEvent) {
      if (!drag) return;
      event.preventDefault();
      if (drag.kind === "move") {
        moveReorder(event);
        return;
      }
      const page = host.pageFromClientPoint(event.clientX, event.clientY) ?? drag.page;
      const { target } = probe(page, event);
      const band = target?.axis === drag.axis ? target : bandUnderPointer(page, event, drag.axis);
      if (!band || band.table.node !== drag.tableNode) return;
      if (band.index === drag.index && drag.moved) return;
      const mode = AXIS[drag.axis].mode;
      const first = host.range.endpointOf(drag.anchor, mode, "first");
      const last = host.range.endpointOf(band.anchor, mode, "last");
      if (!first || !last) return;
      drag.index = band.index;
      drag.moved = true;
      host.range.set(first, last, band.index === drag.startIndex ? mode : "cells");
      host.repaintOverlay();
    },

    finishDrag(event?: PointerEvent) {
      if (!drag) return false;
      const ending = drag;
      drag = null;
      event?.preventDefault?.();
      if (ending.kind === "move") {
        void commitReorder(ending, moveTargetIndex(ending.from, ending.pageOrigin + ending.boundary));
        return true;
      }
      host.range.announce();
      host.repaint();
      return true;
    },

    cancelDrag() {
      drag = null;
    },

    paint(pages: TableGutterPage[]) {
      for (const el of owned) el.remove();
      owned = [];
      if (!armed) return;
      const scaled = pages[armed.page.pageNumber - 1];
      if (scaled && host.scaleOf(scaled).sx !== armed.sx) replace();
      if (!armed) return;
      const page = pages[armed.page.pageNumber - 1];
      if (!page?.overlay) return;
      const { target } = armed;
      const table = host.chromeOf(page).find((t) => t.node === armed!.tableNode);
      if (!table) return;
      const { sx, sy } = host.scaleOf(page);
      const thickness = defaultThickness(page);
      const zoneOf = (axis: GutterAxis) =>
        stripRect(
          table,
          axis,
          axis === "row" ? thickness.x : thickness.y,
          axis === "row" ? thickness.insideX : thickness.insideY,
        );
      for (const axis of ["row", "column"] as const) {
        const rect = zoneOf(axis);
        if (!rect) continue;
        child(page, AXIS[axis].strip, rect.x * sx, rect.y * sy, rect.w * sx, rect.h * sy);
        edge(page, table, axis, "table-gutter-edge", leadingSpan(table, axis), sx, sy);
        const span = selectedSpan(page, table, axis);
        if (span) edge(page, table, axis, "table-gutter-selection", span, sx, sy);
      }
      paintDropIndicator(page, table, sx, sy);
      if (!target) return;
      const rowAxis = target.axis === "row";
      const strip = zoneOf(target.axis);
      if (!strip) return;
      const bands = tableBands(table, target.axis);
      if (target.kind === "strip") {
        const band = bands.find((b) => b.i === target.index);
        if (!band) return;
        const lit = edge(
          page,
          table,
          target.axis,
          "table-gutter-hover",
          { lo: band.start, hi: band.end },
          sx,
          sy,
        );
        if (inSpan(selectedSpan(page, table, target.axis), band)) lit.dataset.selected = "1";
        if (!drag && !host.state().editsBlocked && movableBand(page, table, target.axis, target)) {
          const slab = child(
            page,
            "table-gutter-band",
            rowAxis ? strip.x * sx : band.start * sx,
            rowAxis ? band.start * sy : strip.y * sy,
            rowAxis ? strip.w * sx : band.extent * sx,
            rowAxis ? band.extent * sy : strip.h * sy,
          );
          slab.dataset.move = "ready";
          slab.title = host.t(rowAxis ? "table.dragToMoveRow" : "table.dragToMoveColumn");
        }
        return;
      }
      const box = target.disc;
      if (!box) return;
      const disc = child(page, "table-insert-target", box.x * sx, box.y * sy, box.w * sx, box.h * sy);
      if (armed.touch) disc.dataset.coarse = "1";
      disc.dataset.insert = target.axis;
      disc.textContent = "+";
      disc.title = host.t(rowAxis ? "table.insertRowHere" : "table.insertColumnHere");
    },
  };

  globalThis.addEventListener?.("scroll", () => layer.refresh(), { capture: true, passive: true, signal: editorSignal() });
  return layer;

  function gridAt(node: string) {
    const doc = host.doc();
    if (!doc?.tableInfo) return null;
    const info = doc.tableInfo(node);
    const value = info?.found ? { row: info.row, column: info.column } : null;
    info?.free?.();
    return value;
  }

  function movableBand(page: TableGutterPage, table: GutterTable, axis: GutterAxis, target: GutterTarget | null | undefined) {
    if (target?.kind !== "strip" || !page?.pageNumber) return false;
    const selection = host.range.descriptor();
    if (!selection || selection.mode !== AXIS[axis].mode || selection.table !== table.node) {
      return false;
    }
    const rect = host.range.gridRect();
    if (!rect) return false;
    const single = axis === "row" ? rect.firstRow === rect.lastRow : rect.firstColumn === rect.lastColumn;
    if (!single) return false;
    const bands = tableBands(table, axis);
    const band = bands.find((b) => b.i === target.index);
    if (!band) return false;
    return inSpan(selectedSpan(page, table, axis), band);
  }

  function selectedSpan(page: TableGutterPage, table: GutterTable, axis: GutterAxis): TableGutterSpan | null {
    if (!page?.pageNumber) return null;
    const selection = host.range.descriptor();
    if (!selection || selection.mode !== AXIS[axis].mode || selection.table !== table.node) {
      return null;
    }
    const flat = host.range.rects();
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i + 4 < flat.length; i += 5) {
      const [pageNumber, x, y, width, height] = flat.slice(i, i + 5);
      if (pageNumber !== page.pageNumber) continue;
      const start = axis === "row" ? y : x;
      const extent = axis === "row" ? height : width;
      lo = Math.min(lo, start);
      hi = Math.max(hi, start + extent);
    }
    return hi > lo ? { lo, hi } : null;
  }

  function inSpan(span: TableGutterSpan | null, band: GutterBand | undefined) {
    if (!span || !band) return false;
    const middle = (band.start + band.end) / 2;
    return middle >= span.lo && middle < span.hi;
  }

  function beginReorder(page: TableGutterPage, target: GutterTarget): TableGutterMoveDrag | null {
    if (!movableBand(page, target.table, target.axis, target)) return null;
    const state = host.state();
    if (state.editsBlocked) return null;
    if (state.geometryBlocked) {
      host.status(host.t("table.reason.notTracked"), "warn");
      return null;
    }
    const grid = gridAt(target.anchor);
    const from = target.axis === "row" ? grid?.row : grid?.column;
    if (from == null) return null;
    return {
      kind: "move" as const,
      page,
      axis: target.axis,
      anchor: target.anchor,
      tableNode: target.table.node,
      pageOrigin: from - target.index,
      from,
      boundary: target.index,
      moved: false,
    };
  }

  function moveReorder(event: PointerEvent) {
    if (drag?.kind !== "move") return;
    const page = host.pageFromClientPoint(event.clientX, event.clientY);
    if (page && page.pageNumber !== drag.page.pageNumber) return;
    const table = host.chromeOf(drag.page).find((t) => t.node === drag!.tableNode);
    if (!table) return;
    const bands = tableBands(table, drag.axis);
    const { x, y } = host.pointToTwip(drag.page, event);
    const boundary = dropBoundaryAt(bands, drag.axis === "row" ? y : x);
    if (boundary === drag.boundary && drag.moved) return;
    drag.boundary = boundary;
    drag.moved = true;
    host.repaintOverlay();
  }

  function paintDropIndicator(page: TableGutterPage, table: GutterTable, sx: number, sy: number) {
    if (drag?.kind !== "move" || drag.tableNode !== table.node) return;
    if (page.pageNumber !== drag.page.pageNumber) return;
    const bands = tableBands(table, drag.axis);
    if (!bands.length) return;
    const k = Math.min(Math.max(drag.boundary, 0), bands.length);
    const at = k === bands.length ? bands[bands.length - 1].end : bands[k].start;
    const rowAxis = drag.axis === "row";
    const line = child(
      page,
      "table-move-indicator",
      rowAxis ? table.x * sx : at * sx,
      rowAxis ? at * sy : table.y * sy,
      rowAxis ? table.w * sx : 0,
      rowAxis ? 0 : table.h * sy,
    );
    line.dataset.axis = drag.axis;
  }

  async function commitReorder(gesture: { axis: GutterAxis; anchor: string; from: number }, to: number) {
    const doc = host.doc()!;
    let refusal = "";
    const move = gesture.axis === "row" ? doc.moveTableRow : doc.moveTableColumn;
    await host.runEdit(
      () => {
        try {
          return move.call(doc, gesture.anchor, gesture.from, to);
        } catch (error) {
          refusal = String((error as { message?: unknown } | null | undefined)?.message ?? error ?? "");
          throw error;
        }
      },
      { gate: true },
    );
    if (refusal) {
      host.status(refusal, "warn");
      host.repaintOverlay();
      return;
    }
    host.status(
      host.t(gesture.axis === "row" ? "table.rowMoved" : "table.columnMoved", {
        from: gesture.from + 1,
        to: to + 1,
      }),
    );
    host.range.clear();
    host.repaint();
  }

  function armedTargetAt(page: TableGutterPage | null, event: TableGutterPointer) {
    if (!armed?.tableNode) return null;
    const { target } = probe(page, event);
    return target && target.table.node === armed.tableNode ? target : null;
  }

  function defaultThickness(page: TableGutterPage) {
    const { sx, sy } = host.scaleOf(page);
    const px = targetPxFor(armed?.touch ? "touch" : "mouse");
    return {
      x: px / (sx || 1),
      y: px / (sy || 1),
      insideX: INSIDE_PX / (sx || 1),
      insideY: INSIDE_PX / (sy || 1),
    };
  }

  async function commitInsert(target: GutterTarget) {
    const doc = host.doc()!;
    const insert = target.axis === "row" ? doc.insertRow : doc.insertColumn;
    await host.runEdit(() => insert.call(doc, target.anchor, target.after), { gate: true });
    host.status(host.t(target.axis === "row" ? "table.rowInserted" : "table.columnInserted"));
  }

  function bandUnderPointer(page: TableGutterPage | null, event: TableGutterPointer, axis: GutterAxis) {
    if (!page) return null;
    const { x, y } = host.pointToTwip(page, event);
    for (const table of host.chromeOf(page)) {
      const bands = tableBands(table, axis);
      if (!bands.length) continue;
      const along = axis === "row" ? y : x;
      const band =
        along <= bands[0].start
          ? bands[0]
          : along >= bands[bands.length - 1].end
            ? bands[bands.length - 1]
            : bands.find((b) => along >= b.start && along < b.end);
      if (band) return { table, axis, index: band.i, anchor: band.anchor };
    }
    return null;
  }
}
