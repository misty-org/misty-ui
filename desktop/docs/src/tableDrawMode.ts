// SPDX-License-Identifier: Apache-2.0

import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { setRootData } from "./rootState";
import { reflectControl } from "./controlState";
import { currentScope, defineLocal, maybeCurrentScope, type DocsScope } from "./scope";

export interface TwipPoint {
  x: number;
  y: number;
}

export interface DrawnBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface TableDrawPage {
  pageNumber: number;
  overlay?: HTMLElement | null;
}

export interface TableDrawModeIo {
  pointToTwip(page: TableDrawPage, event: PointerEvent): TwipPoint;
  scaleOf(page: TableDrawPage): { sx: number; sy: number };
  anchorAt(page: TableDrawPage, event: PointerEvent): { node?: string } | null | undefined;
  doc(): WasmDocument | null | undefined;
  runEdit(fn: () => EditResult, options?: { gate?: boolean }): Promise<unknown>;
  status(text: string, kind?: string): void;
  t(key: string): string;
  buttons(): Iterable<Element | null | undefined>;
  blocked(): boolean;
  afterEdit(): void;
}

export interface TableDrawModeInstance {
  toggle(): boolean;
  armed(): boolean;
  disarm(announce?: boolean): void;
  dragging(): boolean;
  tryBegin(page: TableDrawPage, event: PointerEvent): boolean;
  update(event: PointerEvent): void;
  finish(): boolean;
}

interface TableDrawDrag {
  page: TableDrawPage;
  start: TwipPoint;
  current: TwipPoint;
  kind: "line" | "table";
  node: string;
  box: HTMLDivElement;
}

export const MIN_DRAG = 144;

export function drawnBox(start: TwipPoint, end: TwipPoint): DrawnBox {
  const left = Math.min(start.x, end.x);
  const top = Math.min(start.y, end.y);
  return { left, top, width: Math.abs(end.x - start.x), height: Math.abs(end.y - start.y) };
}

export function lineOrientation(start: TwipPoint, end: TwipPoint): "vertical" | "horizontal" {
  return Math.abs(end.y - start.y) > Math.abs(end.x - start.x) ? "vertical" : "horizontal";
}

export function straightLine(start: TwipPoint, end: TwipPoint): [number, number, number, number] {
  if (lineOrientation(start, end) === "vertical") {
    const x = Math.round((start.x + end.x) / 2);
    return [x, Math.round(start.y), x, Math.round(end.y)];
  }
  const y = Math.round((start.y + end.y) / 2);
  return [Math.round(start.x), y, Math.round(end.x), y];
}

export function insideCell(
  box: readonly number[] | null | undefined,
  page: number,
  point: TwipPoint,
): boolean {
  if (!box || box.length < 5 || box[0] !== page) return false;
  const [, x, y, w, h] = box;
  return point.x >= x && point.x <= x + w && point.y >= y && point.y <= y + h;
}

const drawLocal = defineLocal("tableDrawMode", () => ({ active: null as TableDrawModeInstance | null }));

function activeIn(scope: DocsScope | null): TableDrawModeInstance | null {
  return scope ? drawLocal(scope).active : null;
}

export const tableDrawMode = Object.freeze({
  toggle: (scope: DocsScope | null = maybeCurrentScope()) => activeIn(scope)?.toggle() ?? false,
  armed: (scope: DocsScope | null = maybeCurrentScope()) => activeIn(scope)?.armed() ?? false,
  disarm: (announce?: boolean, scope: DocsScope | null = maybeCurrentScope()) => activeIn(scope)?.disarm(announce),
  dragging: (scope: DocsScope | null = maybeCurrentScope()) => activeIn(scope)?.dragging() ?? false,
  tryBegin: (page: TableDrawPage, event: PointerEvent, scope: DocsScope | null = maybeCurrentScope()) => activeIn(scope)?.tryBegin(page, event) ?? false,
  update: (event: PointerEvent, scope: DocsScope | null = maybeCurrentScope()) => activeIn(scope)?.update(event),
  finish: (scope: DocsScope | null = maybeCurrentScope()) => activeIn(scope)?.finish() ?? false,
});

export function createTableDrawMode(io: TableDrawModeIo): TableDrawModeInstance {
  const scope = currentScope();
  let on = false;
  let drag: TableDrawDrag | null = null;

  function reflect() {
    for (const button of io.buttons()) reflectControl(button, { pressed: on }, scope);
    if (on) setRootData("body", "tableDraw", "on", scope);
    else setRootData("body", "tableDraw", null, scope);
  }

  function disarm(announce = false) {
    if (drag) {
      drag.box.remove();
      drag = null;
    }
    if (!on) return;
    on = false;
    reflect();
    if (announce) io.status(io.t("tableDraw.off"));
  }

  function paint() {
    if (!drag) return;
    const { sx, sy } = io.scaleOf(drag.page);
    const style = drag.box.style;
    if (drag.kind === "line") {
      const [x0, y0, x1, y1] = straightLine(drag.start, drag.current);
      style.left = `${Math.min(x0, x1) * sx}px`;
      style.top = `${Math.min(y0, y1) * sy}px`;
      style.width = `${Math.max(1, Math.abs(x1 - x0) * sx)}px`;
      style.height = `${Math.max(1, Math.abs(y1 - y0) * sy)}px`;
      return;
    }
    const box = drawnBox(drag.start, drag.current);
    style.left = `${box.left * sx}px`;
    style.top = `${box.top * sy}px`;
    style.width = `${Math.max(1, box.width * sx)}px`;
    style.height = `${Math.max(1, box.height * sy)}px`;
  }

  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape" || !on) return;
      event.preventDefault();
      event.stopPropagation();
      disarm(true);
    },
    { capture: true, signal: scope.signal },
  );

  const instance: TableDrawModeInstance = {
    toggle() {
      if (on) {
        disarm(true);
        return false;
      }
      if (!io.doc() || io.blocked()) return false;
      on = true;
      reflect();
      io.status(io.t("tableDraw.armed"));
      return true;
    },
    armed: () => on,
    disarm,
    dragging: () => !!drag,

    tryBegin(page: TableDrawPage, event: PointerEvent) {
      if (!on || event.button !== 0) return false;
      const doc = io.doc();
      if (!doc) return false;
      const start = io.pointToTwip(page, event);
      const anchor = io.anchorAt(page, event);
      const node = anchor?.node ?? "";
      const inCell = !!node && doc.inTable(node) && insideCell([...(doc.cellRect?.(node) ?? [])], page.pageNumber, start);
      const box = document.createElement("div");
      box.className = inCell ? "table-draw-line" : "table-draw-preview";
      box.setAttribute("aria-hidden", "true");
      page.overlay?.appendChild(box);
      drag = { page, start, current: start, kind: inCell ? "line" : "table", node, box };
      paint();
      event.preventDefault();
      page.overlay?.setPointerCapture?.(event.pointerId);
      return true;
    },

    update(event: PointerEvent) {
      if (!drag) return;
      drag.current = io.pointToTwip(drag.page, event);
      paint();
    },

    finish() {
      if (!drag) return false;
      const { page, start, current, kind, node, box } = drag;
      box.remove();
      drag = null;
      const doc = io.doc();
      const moved = Math.max(Math.abs(current.x - start.x), Math.abs(current.y - start.y));
      if (!doc || !node || moved < MIN_DRAG) {
        io.status(io.t("tableDraw.armed"));
        return true;
      }
      if (kind === "line") {
        const line = Int32Array.from([page.pageNumber, ...straightLine(start, current)]);
        void io.runEdit(() => doc.drawTableLine(node, line), { gate: true }).then((landed) => {
          if (landed) {
            io.status(io.t("tableDraw.split"));
            io.afterEdit();
          }
        });
      } else {
        const r = drawnBox(start, current);
        const rect = Int32Array.from([r.left, r.top, r.width, r.height].map(Math.round));
        void io.runEdit(() => doc.drawTable(node, rect), { gate: true }).then((landed) => {
          if (landed) {
            io.status(io.t("tableDraw.drawn"));
            io.afterEdit();
          }
        });
      }
      return true;
    },
  };
  drawLocal(scope).active = instance;
  reflect();
  return instance;
}
