// SPDX-License-Identifier: Apache-2.0

import { ROTATE_HANDLE_KIND, ROTATE_HANDLE_REACH } from "./objectRotate";
import { resizeCursorForHandle } from "./pointerCursor";

export type GuideElements = { vertical: HTMLElement | null; horizontal: HTMLElement | null } | null;

export interface Guide {
  axis: "vertical" | "horizontal";
  at: number;
  id: string;
}

export interface GuideScale {
  sx: number;
  sy: number;
}

export interface GuidePage {
  overlay: Element;
  scale: GuideScale;
}

export interface ResizeHandleOptions {
  rotationDegrees?: number;
  onRotateDown?: (event: PointerEvent, pageNumber: number) => void;
  onRotateKey?: (event: KeyboardEvent) => void;
  rotateLabel?: string;
  rotateValueText?: string;
}

export interface GripReach {
  along: Record<number, number>;
  inward: Record<number, number>;
}

export function paintGuides(overlay: Element, state: GuideElements, guides: Guide[], scale: GuideScale): { vertical: HTMLElement | null; horizontal: HTMLElement | null } {
  const next = state ?? { vertical: null, horizontal: null };
  for (const axis of ["vertical", "horizontal"] as const) {
    const guide = guides.find((candidate) => candidate.axis === axis) ?? null;
    let el = next[axis];
    if (!guide) {
      if (el) el.hidden = true;
      continue;
    }
    if (!el) {
      el = document.createElement("div");
      el.className = `object-align-guide is-${axis}`;
      overlay.appendChild(el);
      next[axis] = el;
    }
    el.dataset.guide = guide.id;
    if (axis === "vertical") el.style.left = `${guide.at * scale.sx}px`;
    else el.style.top = `${guide.at * scale.sy}px`;
    el.hidden = false;
  }
  return next;
}

export function clearGuides(state: GuideElements): void {
  if (!state) return;
  state.vertical?.remove();
  state.horizontal?.remove();
}

const SIDE_GRIPS = new Set([1, 3, 5, 7]);

export const SIDE_GRIP_ALONG = 8;
export const SIDE_GRIP_INWARD = 6;

export function sideGripReach(handles: ArrayLike<number>, pageOf: (pageNumber: number) => GuidePage | null): GripReach | null {
  const at: Record<number, [number, number]> = {};
  for (let i = 0; i + 3 < handles.length; i += 4) {
    const [pageNumber, cx, cy, kind] = Array.prototype.slice.call(handles, i, i + 4) as number[];
    const target = pageOf(pageNumber);
    if (!target) continue;
    at[kind] = [cx * target.scale.sx, cy * target.scale.sy];
  }
  if (![0, 1, 2, 3, 4, 5, 6, 7].every((kind) => at[kind])) return null;
  const dist = (a: number, b: number) => Math.hypot(at[a][0] - at[b][0], at[a][1] - at[b][1]);
  const clamp = (value: number, max: number) => Math.max(0, Math.min(max, Math.floor(value)));
  const sides: Array<[number, number, number]> = [
    [1, 0, 5],
    [3, 2, 7],
    [5, 4, 1],
    [7, 6, 3],
  ];
  const along: Record<number, number> = {};
  const inward: Record<number, number> = {};
  for (const [side, corner, opposite] of sides) {
    along[side] = clamp(dist(side, corner) - 4.5 - 10, SIDE_GRIP_ALONG);
    inward[side] = clamp(dist(side, opposite) / 4 - 4.5, SIDE_GRIP_INWARD);
  }
  return { along, inward };
}

export function paintResizeHandles(
  pageOf: (pageNumber: number) => GuidePage | null,
  handles: ArrayLike<number>,
  onGripDown: (event: PointerEvent, pageNumber: number, kind: number) => void,
  options: ResizeHandleOptions = {},
): void {
  const rotation = Number(options.rotationDegrees) || 0;
  const reach = rotation ? null : sideGripReach(handles, pageOf);
  for (let i = 0; i + 3 < handles.length; i += 4) {
    const [pageNumber, cx, cy, kind] = Array.prototype.slice.call(handles, i, i + 4) as number[];
    const target = pageOf(pageNumber);
    if (!target) continue;
    const [px, py] = [cx * target.scale.sx, cy * target.scale.sy];
    if (kind === ROTATE_HANDLE_KIND) {
      if (options.onRotateDown) {
        paintRotationHandle(target.overlay, px, py, rotation, options, (event) =>
          options.onRotateDown?.(event, pageNumber));
      }
      continue;
    }
    const el = document.createElement("div");
    el.className = "object-handle";
    el.dataset.handle = String(kind);
    el.style.left = `${px}px`;
    el.style.top = `${py}px`;
    if (rotation) el.style.cursor = resizeCursorForHandle(kind, rotation);
    if (reach && SIDE_GRIPS.has(kind)) {
      el.style.setProperty("--grip-along", `${reach.along[kind]}px`);
      el.style.setProperty("--grip-inward", `${reach.inward[kind]}px`);
    }
    el.addEventListener("pointerdown", (event) => onGripDown(event, pageNumber, kind));
    target.overlay.appendChild(el);
  }
}

function paintRotationHandle(
  overlay: Element,
  px: number,
  py: number,
  rotation: number,
  options: ResizeHandleOptions,
  onDown: (event: PointerEvent) => void,
): void {
  const radians = (rotation - 90) * (Math.PI / 180);
  const [gx, gy] = [
    px + Math.cos(radians) * ROTATE_HANDLE_REACH,
    py + Math.sin(radians) * ROTATE_HANDLE_REACH,
  ];
  const tether = document.createElement("div");
  tether.className = "object-rotate-tether";
  tether.style.left = `${px}px`;
  tether.style.top = `${py}px`;
  tether.style.height = `${ROTATE_HANDLE_REACH}px`;
  tether.style.transform = `rotate(${rotation}deg)`;
  overlay.appendChild(tether);

  const el = document.createElement("div");
  el.className = "object-handle object-rotate-handle";
  el.dataset.handle = String(ROTATE_HANDLE_KIND);
  el.style.left = `${gx}px`;
  el.style.top = `${gy}px`;
  el.setAttribute("role", "slider");
  el.setAttribute("tabindex", "0");
  el.setAttribute("aria-valuemin", "0");
  el.setAttribute("aria-valuemax", "360");
  el.setAttribute("aria-valuenow", String(Math.round(rotation)));
  if (options.rotateLabel) el.setAttribute("aria-label", options.rotateLabel);
  if (options.rotateValueText) el.setAttribute("aria-valuetext", options.rotateValueText);
  el.addEventListener("pointerdown", onDown);
  if (options.onRotateKey) el.addEventListener("keydown", options.onRotateKey);
  overlay.appendChild(el);
}

export const GRIP_REACH = 20;

export function paintMovePad(
  overlay: Element,
  box: [number, number, number, number],
  scale: GuideScale,
  onTouchDown: (event: PointerEvent) => void,
): HTMLDivElement {
  const [x, y, w, h] = box;
  const pad = document.createElement("div");
  pad.className = "object-move-pad";
  pad.style.left = `${x * scale.sx}px`;
  pad.style.top = `${y * scale.sy}px`;
  pad.style.width = `${w * scale.sx}px`;
  pad.style.height = `${h * scale.sy}px`;
  pad.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch") onTouchDown(event);
  });
  overlay.appendChild(pad);
  return pad;
}

export function paintSizeReadout(preview: Element, label: string): HTMLElement {
  let readout = preview.querySelector<HTMLElement>(":scope > .object-resize-readout");
  if (!readout) {
    readout = document.createElement("span");
    readout.className = "object-resize-readout";
    readout.setAttribute("aria-hidden", "true");
    preview.appendChild(readout);
  }
  readout.textContent = label;
  return readout;
}
