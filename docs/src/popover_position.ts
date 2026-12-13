// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
export interface PopoverAnchorRect {
  left: number;
  top: number;
  bottom: number;
}

export interface PopoverSize {
  width: number;
  height: number;
}

/** Returns the visible element a popover should measure. */
export function popoverAnchor<T extends Element>(requested: T | null | undefined, fallback: T): T {
  return requested?.getClientRects().length ? requested : fallback;
}

/** Places a fixed popover below its anchor, or above when the viewport requires it. */
export function popoverPosition(
  anchor: PopoverAnchorRect,
  menu: PopoverSize,
  viewport: PopoverSize,
  gutter: number = 8,
  gap: number = 4,
): { left: number; top: number } {
  const left = Math.min(
    Math.max(gutter, anchor.left),
    Math.max(gutter, viewport.width - menu.width - gutter),
  );
  const below = anchor.bottom + gap;
  const above = anchor.top - menu.height - gap;
  const top =
    below + menu.height <= viewport.height - gutter
      ? below
      : Math.max(gutter, above);
  return { left: Math.round(left), top: Math.round(top) };
}
