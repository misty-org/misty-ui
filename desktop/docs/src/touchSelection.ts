// SPDX-License-Identifier: Apache-2.0

import { t } from "./i18n";
import { editorSignal } from "./domRoot";

const MIN_TOUCH_TARGET_PX = 44;

export interface TouchPoint {
  x: number;
  y: number;
}

export type TouchHandleWhich = "start" | "end";

export interface TouchHandle {
  which: TouchHandleWhich;
  x: number;
  y: number;
}

export interface TouchSelectionPosition {
  node: string;
  offset: number;
}

export interface TouchSelectionRange {
  anchor: TouchSelectionPosition;
  focus: TouchSelectionPosition;
}

export interface TouchSelectionPage {
  overlay?: HTMLElement | null;
  canvas?: HTMLCanvasElement | null;
}

export interface TouchSelectionScale {
  rect: DOMRect;
  sx: number;
  sy: number;
}

export interface TouchSelectionClientPoint {
  clientX: number;
  clientY: number;
}

export interface TouchSelectionIo {
  view: Window;
  surface: HTMLElement;
  mount: HTMLElement;
  makeEl: <K extends keyof HTMLElementTagNameMap>(tag: K) => HTMLElementTagNameMap[K];
  enabled: () => boolean;
  pageAt: (x: number, y: number) => TouchSelectionPage | null | undefined;
  scaleOf: (page: TouchSelectionPage) => TouchSelectionScale;
  anchorAt: (page: TouchSelectionPage, event: TouchSelectionClientPoint) => TouchSelectionPosition | null | undefined;
  caretRect: (p: TouchSelectionPosition) => number[];
  wordAt: (node: string, offset: number) => number[];
  selection: () => TouchSelectionRange | null | undefined;
  setSelection: (next: TouchSelectionRange) => void;
  draw: () => void;
  focus: () => void;
  cancelGesture: () => void;
}

export const LONG_PRESS_MS = 750;

export const MOVE_MIN_DIST_PX = 20;

export const TRACK_TARGET_EPS_PX = 20;

export const HANDLE_DOT_PX = 14;

export const HANDLE_TARGET_PX = Math.max(MIN_TOUCH_TARGET_PX, 2 * TRACK_TARGET_EPS_PX);

export const MAGNIFIER_PX = 100;
export const MAGNIFIER_SCALE = 2;
export const MAGNIFIER_GAP_PX = 25;

export function movedPastThreshold(from: TouchPoint, to: TouchPoint, slop = MOVE_MIN_DIST_PX): boolean {
  return Math.abs(to.x - from.x) > slop || Math.abs(to.y - from.y) > slop;
}

export function pointerDragSelects(event: { pointerType?: string } | null | undefined): boolean {
  return event?.pointerType !== "touch";
}

export function handleAtPoint(
  handles: readonly TouchHandle[] | null | undefined,
  point: TouchPoint,
  eps = TRACK_TARGET_EPS_PX,
): TouchHandleWhich | null {
  let best: TouchHandleWhich | null = null;
  let bestDistance = Infinity;
  for (const handle of handles ?? []) {
    const dx = Math.abs(handle.x - point.x);
    const dy = Math.abs(handle.y - point.y);
    if (dx > eps || dy > eps) continue;
    const distance = dx + dy;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = handle.which;
    }
  }
  return best;
}

export function rectIsBefore(a: readonly number[], b: readonly number[]): boolean {
  if (a[0] !== b[0]) return a[0] < b[0];
  if (a[2] !== b[2]) return a[2] < b[2];
  return a[1] < b[1];
}

export function orderEnds<T extends { rect: readonly number[] }>(anchor: T, focus: T): { start: T; end: T; swapped: boolean } {
  const forward = rectIsBefore(anchor.rect, focus.rect);
  return {
    start: forward ? anchor : focus,
    end: forward ? focus : anchor,
    swapped: !forward,
  };
}

export interface MagnifierPlacementInput {
  x: number;
  y: number;
  viewWidth: number;
  viewHeight: number;
  size?: number;
  gap?: number;
}

export function magnifierPlacement({
  x,
  y,
  viewWidth,
  viewHeight,
  size = MAGNIFIER_PX,
  gap = MAGNIFIER_GAP_PX,
}: MagnifierPlacementInput): { left: number; top: number; flipped: boolean } {
  let top = y - gap - size;
  let flipped = false;
  if (top < 0) {
    top = y + gap;
    flipped = true;
  }
  if (top + size > viewHeight) top = viewHeight - size;
  top = Math.max(0, top);
  const left = Math.max(0, Math.min(x - size / 2, viewWidth - size));
  return { left, top, flipped };
}

export interface MagnifierSourceInput {
  x: number;
  y: number;
  width: number;
  height: number;
  size: number;
  scale?: number;
}

export function magnifierSource({ x, y, width, height, size, scale = MAGNIFIER_SCALE }: MagnifierSourceInput): {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  dx: number;
  dy: number;
} {
  let sx = x - size / 2;
  let sy = y - size / 2;
  let dx = 0;
  let dy = 0;
  if (sx < 0) {
    dx = -sx * scale;
    sx = 0;
  }
  if (sy < 0) {
    dy = -sy * scale;
    sy = 0;
  }
  const sw = Math.max(0, Math.min(size, width - sx));
  const sh = Math.max(0, Math.min(size, height - sy));
  return { sx, sy, sw, sh, dx, dy };
}

const samePoint = (a: TouchSelectionPosition | null | undefined, b: TouchSelectionPosition | null | undefined) => !!a && !!b && a.node === b.node && a.offset === b.offset;

export function createTouchSelection(io: TouchSelectionIo) {
  let handles: TouchHandle[] = [];
  let press: { x: number; y: number; timer: number } | null = null;
  let drag: { fixed: TouchSelectionPosition } | null = null;
  let touchTier = false;
  let glass: { el: HTMLDivElement; face: HTMLCanvasElement } | null = null;

  const clear = () => {
    if (press?.timer) io.view.clearTimeout(press.timer);
    press = null;
  };

  function selectWord(page: TouchSelectionPage, event: TouchSelectionClientPoint): boolean {
    const at = io.anchorAt(page, event);
    if (!at) return false;
    io.focus();
    const bounds = io.wordAt(at.node, at.offset);
    if (bounds.length !== 2) return false;
    io.setSelection({
      anchor: { node: at.node, offset: bounds[0] },
      focus: { node: at.node, offset: bounds[1] },
    });
    io.draw();
    return true;
  }

  function paint(pages: readonly (TouchSelectionPage | undefined)[]) {
    handles = [];
    if (!touchTier || !io.enabled()) return;
    const selection = io.selection();
    if (!selection) return;
    if (samePoint(selection.anchor, selection.focus)) return;
    const anchor = { at: selection.anchor, rect: io.caretRect(selection.anchor) };
    const focus = { at: selection.focus, rect: io.caretRect(selection.focus) };
    if (anchor.rect.length < 5 || focus.rect.length < 5) return;
    const ends = orderEnds(anchor, focus);
    placeHandle(pages, "start", ends.start.rect);
    placeHandle(pages, "end", ends.end.rect);
  }

  function placeHandle(pages: readonly (TouchSelectionPage | undefined)[], which: TouchHandleWhich, rect: number[]) {
    const [pageNumber, x, y, , h] = rect;
    const page = pages[pageNumber - 1];
    if (!page?.overlay) return;
    const { rect: box, sx, sy } = io.scaleOf(page);
    const cx = x * sx;
    const cy =
      which === "start" ? y * sy - HANDLE_DOT_PX / 2 : (y + h) * sy + HANDLE_DOT_PX / 2;
    const el = io.makeEl("div");
    el.className = `touch-handle is-${which}`;
    el.style.left = `${cx - HANDLE_TARGET_PX / 2}px`;
    el.style.top = `${cy - HANDLE_TARGET_PX / 2}px`;
    el.style.width = `${HANDLE_TARGET_PX}px`;
    el.style.height = `${HANDLE_TARGET_PX}px`;
    el.dataset.handle = which;
    el.setAttribute("role", "button");
    el.setAttribute(
      "aria-label",
      t(which === "start" ? "touchSelection.startHandle" : "touchSelection.endHandle"),
    );
    page.overlay.appendChild(el);
    handles.push({ which, x: box.left + cx, y: box.top + cy });
  }

  function showGlass(page: TouchSelectionPage | null | undefined, x: number, y: number): void {
    const canvas = page?.canvas;
    if (!canvas?.width || !canvas?.height) return hideGlass();
    if (!glass) {
      const el = io.makeEl("div");
      el.className = "touch-magnifier";
      el.setAttribute("aria-hidden", "true");
      const face = io.makeEl("canvas");
      el.appendChild(face);
      io.mount.appendChild(el);
      glass = { el, face };
    }
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return hideGlass();
    const ratio = canvas.width / rect.width;
    const source = magnifierSource({
      x: (x - rect.left) * ratio,
      y: (y - rect.top) * ratio,
      width: canvas.width,
      height: canvas.height,
      size: (MAGNIFIER_PX / MAGNIFIER_SCALE) * ratio,
    });
    const face = glass.face;
    const side = Math.round(MAGNIFIER_PX * ratio);
    if (face.width !== side) {
      face.width = side;
      face.height = side;
    }
    const ctx = face.getContext("2d") as CanvasRenderingContext2D;
    ctx.clearRect(0, 0, side, side);
    if (source.sw > 0 && source.sh > 0) {
      ctx.drawImage(
        canvas,
        source.sx,
        source.sy,
        source.sw,
        source.sh,
        source.dx,
        source.dy,
        source.sw * MAGNIFIER_SCALE,
        source.sh * MAGNIFIER_SCALE,
      );
    }
    const place = magnifierPlacement({
      x,
      y,
      viewWidth: io.view.innerWidth,
      viewHeight: io.view.innerHeight,
    });
    glass.el.style.left = `${place.left}px`;
    glass.el.style.top = `${place.top}px`;
    glass.el.dataset.flipped = place.flipped ? "1" : "0";
    glass.el.hidden = false;
  }

  function hideGlass() {
    if (glass) glass.el.hidden = true;
  }

  function dragTo(x: number, y: number) {
    const page = io.pageAt(x, y);
    if (!page) return;
    const at = io.anchorAt(page, { clientX: x, clientY: y });
    if (at) {
      io.setSelection({ anchor: (drag as { fixed: TouchSelectionPosition }).fixed, focus: at });
      io.draw();
    }
    showGlass(page, x, y);
  }

  function fixedEndFor(which: TouchHandleWhich): TouchSelectionPosition | null {
    const selection = io.selection();
    if (!selection) return null;
    const anchor = { at: selection.anchor, rect: io.caretRect(selection.anchor) };
    const focus = { at: selection.focus, rect: io.caretRect(selection.focus) };
    if (anchor.rect.length < 5 || focus.rect.length < 5) return null;
    const ends = orderEnds(anchor, focus);
    return (which === "start" ? ends.end : ends.start).at;
  }

  function onPointerDown(event: PointerEvent) {
    if (event.pointerType !== "touch") {
      touchTier = false;
      return;
    }
    touchTier = true;
    clear();
    drag = null;
    if (!io.enabled()) return;
    const point = { x: event.clientX, y: event.clientY };
    const which =
      ((event.target as Element | null)?.closest?.<HTMLElement>(".touch-handle")?.dataset?.handle as TouchHandleWhich | undefined) ?? handleAtPoint(handles, point);
    if (which) {
      const fixed = fixedEndFor(which);
      if (fixed) {
        drag = { fixed };
        event.preventDefault();
        event.stopPropagation();
        dragTo(point.x, point.y);
        return;
      }
    }
    press = {
      ...point,
      timer: io.view.setTimeout(() => {
        const held = press;
        press = null;
        if (!held || !io.enabled()) return;
        io.cancelGesture();
        const page = io.pageAt(held.x, held.y);
        if (!page) return;
        const at = { clientX: held.x, clientY: held.y };
        selectWord(page, at);
        const selection = io.selection();
        if (!selection) return;
        const anchor = { at: selection.anchor, rect: io.caretRect(selection.anchor) };
        const focus = { at: selection.focus, rect: io.caretRect(selection.focus) };
        drag =
          anchor.rect.length >= 5 && focus.rect.length >= 5
            ? { fixed: orderEnds(anchor, focus).start.at }
            : { fixed: selection.anchor };
        io.draw();
        showGlass(page, held.x, held.y);
      }, LONG_PRESS_MS),
    };
  }

  function onPointerMove(event: PointerEvent) {
    if (event.pointerType !== "touch") return;
    if (drag) {
      event.preventDefault();
      dragTo(event.clientX, event.clientY);
      return;
    }
    if (!press) return;
    if (movedPastThreshold(press, { x: event.clientX, y: event.clientY })) clear();
  }

  function onPointerUp() {
    clear();
    drag = null;
    hideGlass();
  }

  io.surface.addEventListener("pointerdown", onPointerDown, true);
  io.view.addEventListener("pointermove", onPointerMove, { capture: true, signal: editorSignal() });
  io.view.addEventListener("pointerup", onPointerUp, { capture: true, signal: editorSignal() });
  io.surface.addEventListener(
    "touchmove",
    (event) => {
      if (drag) event.preventDefault();
    },
    { passive: false },
  );

  const clearance = () => (handles.length ? (HANDLE_TARGET_PX + HANDLE_DOT_PX) / 2 : 0);

  return { paint, selectWord, clearance, cancel: onPointerUp, handles: () => handles };
}
