// SPDX-License-Identifier: Apache-2.0

export interface ZoomAnchor {
  pageIndex: number;
  tx: number;
  ty: number;
  clientX: number;
  clientY: number;
}

export interface ClientPoint {
  x: number;
  y: number;
}

export function captureAnchor(
  pageIndex: number,
  rect: { left: number; top: number },
  sx: number,
  sy: number,
  client: ClientPoint,
): ZoomAnchor {
  return {
    pageIndex,
    tx: (client.x - rect.left) / sx,
    ty: (client.y - rect.top) / sy,
    clientX: client.x,
    clientY: client.y,
  };
}

export function anchorScrollDelta(
  anchor: ZoomAnchor,
  rect: { left: number; top: number },
  sx: number,
  sy: number,
): { dx: number; dy: number } {
  const nowX = rect.left + anchor.tx * sx;
  const nowY = rect.top + anchor.ty * sy;
  return { dx: nowX - anchor.clientX, dy: nowY - anchor.clientY };
}

export function anchorPoint(
  pointer: ClientPoint | null | undefined,
  caret: ClientPoint | null | undefined,
  view: { left: number; top: number; right: number; bottom: number },
): { x: number; y: number; source: "pointer" | "caret" | "view" } {
  if (pointer) return { x: pointer.x, y: pointer.y, source: "pointer" };
  if (
    caret &&
    caret.x >= view.left &&
    caret.x <= view.right &&
    caret.y >= view.top &&
    caret.y <= view.bottom
  ) {
    return { x: caret.x, y: caret.y, source: "caret" };
  }
  return { x: (view.left + view.right) / 2, y: (view.top + view.bottom) / 2, source: "view" };
}

export const SIDE_GUTTER_PX = 24;

export function sideGutterScroll(
  pageRect: { left: number; right: number },
  view: { left: number; right: number },
  gutter: number = SIDE_GUTTER_PX,
): number {
  const width = pageRect.right - pageRect.left;
  if (width <= view.right - view.left - 2 * gutter) return 0;
  const leftGap = pageRect.left - view.left;
  if (leftGap > gutter) return leftGap - gutter;
  const rightGap = view.right - pageRect.right;
  if (rightGap > gutter) return -(rightGap - gutter);
  return 0;
}
