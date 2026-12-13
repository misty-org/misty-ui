import { useEffect, useState, type RefObject } from "react";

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

/**
 * Whether the element scrolls at its very top, kept current as it scrolls: a sheet may be dragged
 * down by its content only from there, and a large title shows only there.
 */
export function useScrollEdge(ref: RefObject<HTMLElement | null>): boolean {
  const [top, setTop] = useState(true);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const update = () => setTop(atScrollTop(element));
    update();
    element.addEventListener("scroll", update, { passive: true });
    return () => element.removeEventListener("scroll", update);
  }, [ref]);
  return top;
}
