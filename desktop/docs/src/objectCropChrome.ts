// SPDX-License-Identifier: Apache-2.0

import { editorSignal } from "./domRoot";

export const MIN_CROP_KEEP = 0.08;

const MOVES: ReadonlyArray<{ left: boolean; right: boolean; top: boolean; bottom: boolean }> = [
  { left: true, right: false, top: true, bottom: false },
  { left: false, right: false, top: true, bottom: false },
  { left: false, right: true, top: true, bottom: false },
  { left: false, right: true, top: false, bottom: false },
  { left: false, right: true, top: false, bottom: true },
  { left: false, right: false, top: false, bottom: true },
  { left: true, right: false, top: false, bottom: true },
  { left: true, right: false, top: false, bottom: false },
];

export interface Crop {
  l: number;
  t: number;
  r: number;
  b: number;
}

export interface GripDragIo {
  onMove: (event: PointerEvent) => void;
  onEnd: (cancelled: boolean) => void;
  signal?: AbortSignal;
}

export interface CropChromeIo {
  sizeLabel: string;
  onGripDown: (event: PointerEvent, kind: number) => void;
}

export interface KeptRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type PlacedBox = [number, number, number, number];

export function cropFromDrag(startCrop: Crop, handleKind: number, dxFraction: number, dyFraction: number): Crop {
  const moves = MOVES[handleKind];
  const crop = { ...startCrop };
  if (!moves) return crop;
  if (moves.left) {
    crop.l = Math.min(Math.max(0, startCrop.l + dxFraction), 1 - startCrop.r - MIN_CROP_KEEP);
  }
  if (moves.right) {
    crop.r = Math.min(Math.max(0, startCrop.r - dxFraction), 1 - startCrop.l - MIN_CROP_KEEP);
  }
  if (moves.top) {
    crop.t = Math.min(Math.max(0, startCrop.t + dyFraction), 1 - startCrop.b - MIN_CROP_KEEP);
  }
  if (moves.bottom) {
    crop.b = Math.min(Math.max(0, startCrop.b - dyFraction), 1 - startCrop.t - MIN_CROP_KEEP);
  }
  return crop;
}

export function beginGripDrag(event: PointerEvent, io: GripDragIo): void {
  event.preventDefault();
  event.stopPropagation();
  const signal = io.signal ?? editorSignal();
  const move = (e: PointerEvent) => io.onMove(e);
  const finish = (cancelled: boolean) => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", cancel);
    window.removeEventListener("blur", cancel);
    io.onEnd(cancelled);
  };
  const up = (e: PointerEvent) => {
    finish(false);
    e.preventDefault();
  };
  const cancel = () => finish(true);
  window.addEventListener("pointermove", move, { signal });
  window.addEventListener("pointerup", up, { signal });
  window.addEventListener("pointercancel", cancel, { signal });
  window.addEventListener("blur", cancel, { signal });
}

export function keptRect(box: PlacedBox, crop: Crop): KeptRect {
  const [bx, by, bw, bh] = box;
  return {
    x: bx + crop.l * bw,
    y: by + crop.t * bh,
    w: bw * (1 - crop.l - crop.r),
    h: bh * (1 - crop.t - crop.b),
  };
}

function gripPoints(kept: KeptRect): Array<[number, number]> {
  const { x, y, w, h } = kept;
  return [
    [x, y], [x + w / 2, y], [x + w, y], [x + w, y + h / 2],
    [x + w, y + h], [x + w / 2, y + h], [x, y + h], [x, y + h / 2],
  ];
}

export function paintCropChrome(overlay: Element, box: PlacedBox, crop: Crop, scale: { sx: number; sy: number }, io: CropChromeIo): void {
  const [bx, by, bw, bh] = box;
  const kept = keptRect(box, crop);
  const put = (className: string, x: number, y: number, w: number, h: number): HTMLDivElement | null => {
    if (w <= 0 || h <= 0) return null;
    const el = document.createElement("div");
    el.className = className;
    el.style.left = `${x * scale.sx}px`;
    el.style.top = `${y * scale.sy}px`;
    el.style.width = `${w * scale.sx}px`;
    el.style.height = `${h * scale.sy}px`;
    overlay.appendChild(el);
    return el;
  };
  put("object-crop-dim", bx, by, bw, kept.y - by);
  put("object-crop-dim", bx, kept.y + kept.h, bw, by + bh - (kept.y + kept.h));
  put("object-crop-dim", bx, kept.y, kept.x - bx, kept.h);
  put("object-crop-dim", kept.x + kept.w, kept.y, bx + bw - (kept.x + kept.w), kept.h);
  const rect = put("object-crop-rect", kept.x, kept.y, kept.w, kept.h);
  if (rect && io.sizeLabel) {
    const readout = document.createElement("span");
    readout.className = "object-resize-readout";
    readout.setAttribute("aria-hidden", "true");
    readout.textContent = io.sizeLabel;
    rect.appendChild(readout);
  }
  gripPoints(kept).forEach(([cx, cy], kind) => {
    const el = document.createElement("div");
    el.className = "object-crop-handle";
    el.dataset.handle = String(kind);
    el.style.left = `${cx * scale.sx}px`;
    el.style.top = `${cy * scale.sy}px`;
    el.addEventListener("pointerdown", (event) => io.onGripDown(event, kind));
    overlay.appendChild(el);
  });
}
