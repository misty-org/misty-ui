// SPDX-License-Identifier: Apache-2.0

export const EDGE_SCROLL_BAND_PX = 56;

export const EDGE_SCROLL_MAX_PX = 24;

export function edgeScrollStep(rect: { top: number; bottom: number; left: number; right: number }, x: number, y: number): { dx: number; dy: number } {
  const along = (value: number, low: number, high: number) => {
    if (value < low + EDGE_SCROLL_BAND_PX) {
      const ratio = Math.min(1, (low + EDGE_SCROLL_BAND_PX - value) / EDGE_SCROLL_BAND_PX);
      return -Math.ceil(ratio * EDGE_SCROLL_MAX_PX);
    }
    if (value > high - EDGE_SCROLL_BAND_PX) {
      const ratio = Math.min(1, (value - (high - EDGE_SCROLL_BAND_PX)) / EDGE_SCROLL_BAND_PX);
      return Math.ceil(ratio * EDGE_SCROLL_MAX_PX);
    }
    return 0;
  };
  return { dx: along(x, rect.left, rect.right), dy: along(y, rect.top, rect.bottom) };
}
