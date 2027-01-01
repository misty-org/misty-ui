// SPDX-License-Identifier: Apache-2.0

export const DRAW_CLICK_THRESHOLD_TWIPS = 40;

export const DEFAULT_SHAPE_TWIPS = Object.freeze({ width: 2880, height: 1440 });

export interface DrawPoint {
  x: number;
  y: number;
}

export interface DrawRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface DrawRectOptions {
  square?: boolean;
}

export const MIN_SHAPE_TWIPS = 144;

export function drawnRect(start: DrawPoint, current: DrawPoint, options: DrawRectOptions = {}): DrawRect {
  let dx = current.x - start.x;
  let dy = current.y - start.y;
  if (options.square) {
    const side = Math.max(Math.abs(dx), Math.abs(dy));
    dx = Math.sign(dx || 1) * side;
    dy = Math.sign(dy || 1) * side;
  }
  return {
    left: Math.min(start.x, start.x + dx),
    top: Math.min(start.y, start.y + dy),
    width: Math.abs(dx),
    height: Math.abs(dy),
  };
}

export function isClickNotDrag(rect: DrawRect): boolean {
  return rect.width < DRAW_CLICK_THRESHOLD_TWIPS && rect.height < DRAW_CLICK_THRESHOLD_TWIPS;
}

export function committedRect(rect: DrawRect): DrawRect {
  if (isClickNotDrag(rect)) {
    return {
      left: rect.left,
      top: rect.top,
      width: DEFAULT_SHAPE_TWIPS.width,
      height: DEFAULT_SHAPE_TWIPS.height,
    };
  }
  return {
    left: rect.left,
    top: rect.top,
    width: Math.max(rect.width, MIN_SHAPE_TWIPS),
    height: Math.max(rect.height, MIN_SHAPE_TWIPS),
  };
}

export function clampToPage(rect: DrawRect, pageTwips: { width: number; height: number }): DrawRect {
  const width = Math.min(rect.width, pageTwips.width);
  const height = Math.min(rect.height, pageTwips.height);
  return {
    left: Math.max(0, Math.min(rect.left, pageTwips.width - width)),
    top: Math.max(0, Math.min(rect.top, pageTwips.height - height)),
    width,
    height,
  };
}
