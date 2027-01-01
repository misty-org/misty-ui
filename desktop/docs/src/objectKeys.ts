// SPDX-License-Identifier: Apache-2.0

export interface CropInsets {
  l: number;
  t: number;
  r: number;
  b: number;
}

export interface NudgeKey {
  key: string;
  shiftKey?: boolean;
  ctrlKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
}

export interface CropKeyIo {
  session: { crop: CropInsets } | null;
  commit: () => void;
  cancel: () => void;
  redraw: () => void;
  nothingToMove: () => void;
}

const ARROWS: Record<string, [number, number] | undefined> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

export const NUDGE_TWIP = 45;
export const NUDGE_TWIP_LARGE = 180;
export const NUDGE_TWIP_FINE = 15;

export function objectNudge(event: NudgeKey): { dx: number; dy: number; step: number } | null {
  const direction = ARROWS[event.key];
  if (!direction || event.metaKey) return null;
  const step = event.ctrlKey || event.altKey
    ? NUDGE_TWIP_FINE
    : event.shiftKey
      ? NUDGE_TWIP_LARGE
      : NUDGE_TWIP;
  return { dx: direction[0], dy: direction[1], step };
}

export const CROP_PAN = 0.01;
export const CROP_PAN_LARGE = 0.05;

export function panCrop(crop: CropInsets, key: string, large: boolean): { crop: CropInsets; moved: boolean } | null {
  const direction = ARROWS[key];
  if (!direction) return null;
  const step = large ? CROP_PAN_LARGE : CROP_PAN;
  const next = { ...crop };
  const [dx, dy] = direction;
  if (dx !== 0) {
    const room = dx > 0 ? crop.r : crop.l;
    const d = Math.min(step, Math.max(0, room)) * dx;
    next.l = crop.l + d;
    next.r = crop.r - d;
  } else {
    const room = dy > 0 ? crop.b : crop.t;
    const d = Math.min(step, Math.max(0, room)) * dy;
    next.t = crop.t + d;
    next.b = crop.b - d;
  }
  const moved = next.l !== crop.l || next.t !== crop.t;
  return { crop: next, moved };
}

export function handleCropKey(event: KeyboardEvent, io: CropKeyIo): boolean {
  if (event.key === "Enter") {
    event.preventDefault();
    io.commit();
    return true;
  }
  if (event.key === "Escape") {
    event.preventDefault();
    io.cancel();
    return true;
  }
  if (!io.session) return false;
  const pan = panCrop(io.session.crop, event.key, event.shiftKey);
  if (!pan) return false;
  event.preventDefault();
  if (pan.moved) {
    io.session.crop = pan.crop;
    io.redraw();
  } else {
    io.nothingToMove();
  }
  return true;
}
