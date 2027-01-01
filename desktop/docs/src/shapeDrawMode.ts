// SPDX-License-Identifier: Apache-2.0

import { clampToPage, committedRect, drawnRect } from "./shapeDraw";
import type { DrawPoint, DrawRect } from "./shapeDraw";
import { shapePreviewShape } from "./shapeCatalogue";
import { setRootData } from "./rootState";

const SVG_NS = "http://www.w3.org/2000/svg";

export interface ShapeDrawPage {
  wTwip: number;
  hTwip: number;
  overlay?: HTMLElement | null;
}

export type ShapeDrawOutline = Parameters<typeof shapePreviewShape>[0];

export interface ShapeDrawPlacement extends DrawRect {
  page: ShapeDrawPage;
}

export interface ShapeDrawModeIo {
  pointToTwip: (page: ShapeDrawPage, event: PointerEvent) => DrawPoint;
  scaleOf: (page: ShapeDrawPage) => { sx: number; sy: number };
  outlineFor: (token: string) => ShapeDrawOutline | null;
  insert: (token: string, rect: ShapeDrawPlacement) => void;
  setStatus: (text: string, kind?: string) => void;
  t: (key: string) => string;
}

interface ShapeDrawGesture {
  page: ShapeDrawPage;
  start: DrawPoint;
  current: DrawPoint;
  square: boolean;
  box: HTMLDivElement;
  rect: DrawRect | null;
}

export interface ShapeDrawMode {
  arm(token: string): void;
  disarm(announce?: boolean): void;
  armedToken: () => string | null;
  dragging: () => boolean;
  tryBeginDraw(page: ShapeDrawPage, event: PointerEvent): boolean;
  update(event: PointerEvent): void;
  finish(): boolean;
}

export function createShapeDrawMode(io: ShapeDrawModeIo): ShapeDrawMode {
  let armed: string | null = null;
  let drag: ShapeDrawGesture | null = null;

  function paint() {
    if (!drag) return;
    const { sx, sy } = io.scaleOf(drag.page);
    const rect = clampToPage(
      drawnRect(drag.start, drag.current, { square: drag.square }),
      { width: drag.page.wTwip, height: drag.page.hTwip },
    );
    drag.rect = rect;
    const box = drag.box;
    box.style.left = `${rect.left * sx}px`;
    box.style.top = `${rect.top * sy}px`;
    box.style.width = `${Math.max(1, rect.width * sx)}px`;
    box.style.height = `${Math.max(1, rect.height * sy)}px`;
  }

  function previewNode(token: string): SVGSVGElement {
    const outline = io.outlineFor(token);
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("aria-hidden", "true");
    if (!outline) return svg;
    const spec = shapePreviewShape(outline, 100);
    const node = document.createElementNS(SVG_NS, spec.tag);
    for (const [name, value] of Object.entries(spec.attrs)) node.setAttribute(name, String(value));
    svg.appendChild(node);
    return svg;
  }

  return {
    arm(token: string) {
      armed = token;
      drag = null;
      setRootData("body", "shapeDraw", token);
      io.setStatus(io.t("shape.drawHint"));
    },
    disarm(announce = false) {
      armed = null;
      if (drag) {
        drag.box.remove();
        drag = null;
      }
      setRootData("body", "shapeDraw", null);
      if (announce) io.setStatus(io.t("shape.drawCancelled"));
    },
    armedToken: () => armed,
    dragging: () => !!drag,

    tryBeginDraw(page: ShapeDrawPage, event: PointerEvent) {
      if (!armed || event.button !== 0) return false;
      const start = io.pointToTwip(page, event);
      const box = document.createElement("div");
      box.className = "shape-draw-preview";
      box.dataset.shapeDraw = armed;
      box.appendChild(previewNode(armed));
      page.overlay?.appendChild(box);
      drag = { page, start, current: start, square: event.shiftKey, box, rect: null };
      paint();
      event.preventDefault();
      page.overlay?.setPointerCapture?.(event.pointerId);
      return true;
    },

    update(event: PointerEvent) {
      if (!drag) return;
      drag.current = io.pointToTwip(drag.page, event);
      drag.square = event.shiftKey;
      paint();
    },

    finish() {
      if (!drag) return false;
      const { page, rect } = drag;
      const token = armed as string;
      drag.box.remove();
      drag = null;
      const placed = clampToPage(committedRect(rect ?? { left: 0, top: 0, width: 0, height: 0 }), {
        width: page.wTwip,
        height: page.hTwip,
      });
      this.disarm(false);
      io.insert(token, { page, ...placed });
      return true;
    },
  };
}
