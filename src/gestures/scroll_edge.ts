function scrolls(element: HTMLElement): boolean {
  if (element.scrollHeight <= element.clientHeight) return false;
  const overflow = getComputedStyle(element).overflowY;
  return overflow === "auto" || overflow === "scroll";
}

/**
 * The nearest element from `target` up to `boundary` (both included) that scrolls up and down, or
 * null when nothing between them does: what a drag on a sheet hands to when its content can scroll.
 */
export function scrollerWithin(target: EventTarget | null, boundary: HTMLElement): HTMLElement | null {
  let node = target instanceof Element ? target : null;
  while (node && node instanceof HTMLElement) {
    if (scrolls(node)) return node;
    if (node === boundary) return null;
    node = node.parentElement;
  }
  return null;
}

/** Whether a scroller rests at its top, within one pixel. */
export function atScrollTop(element: HTMLElement | null): boolean {
  return !element || element.scrollTop <= 1;
}
