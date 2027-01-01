// SPDX-License-Identifier: Apache-2.0

export interface ScrollTargetInput {
  marker: { top: number; bottom: number; height: number };
  viewport: { top: number; bottom: number; height: number };
  current: number;
  max: number;
  scale: number;
  block: "nearest" | "center";
  margin: number;
}

export interface ScrollLeftInput {
  marker: { left: number; right: number };
  viewport: { left: number; right: number };
  current: number;
  max: number;
  margin: number;
}

export function scrollTargetFor({ marker, viewport, current, max, scale, block, margin }: ScrollTargetInput): number | null {
  let delta: number;
  if (block === "center") {
    delta = marker.top + marker.height / 2 - (viewport.top + viewport.height / 2);
  } else if (marker.top < viewport.top) {
    delta = marker.top - viewport.top - margin;
  } else if (marker.bottom > viewport.bottom) {
    delta = marker.bottom - viewport.bottom + margin;
  } else {
    return null;
  }
  const perScrollPx = scale > 1 ? scale : 1;
  return Math.max(0, Math.min(max, current + delta / perScrollPx));
}

export function scrollLeftFor({ marker, viewport, current, max, margin }: ScrollLeftInput): number | null {
  let delta: number;
  if (marker.left < viewport.left) {
    delta = marker.left - viewport.left - margin;
  } else if (marker.right > viewport.right) {
    const tooWide = marker.right - marker.left + 2 * margin > viewport.right - viewport.left;
    if (tooWide && marker.left <= viewport.right) return null;
    delta = tooWide ? marker.left - viewport.left - margin : marker.right - viewport.right + margin;
  } else {
    return null;
  }
  const target = Math.max(0, Math.min(max, current + delta));
  return target === current ? null : target;
}
