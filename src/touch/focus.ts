import { useLayoutEffect, useRef, type RefObject } from "react";

const pageStart = "[data-slot=large-title], h1";
const pageBody = "[data-slot=stack-page]";
const focusableSelector =
  "a[href], area[href], button, input, select, textarea, summary, iframe, [contenteditable], [tabindex]";

function focusableByItself(element: HTMLElement): boolean {
  return element.matches(focusableSelector);
}

function usable(element: HTMLElement): boolean {
  if (!element.isConnected) return false;
  if (element.closest("[inert]")) return false;
  if ((element as HTMLButtonElement).disabled) return false;
  return true;
}

function focusNow(element: HTMLElement): boolean {
  element.focus({ preventScroll: true });
  return document.activeElement === element;
}

/**
 * Where a page starts for VoiceOver and TalkBack: its large title (`[data-slot=large-title]`), else
 * its first heading, else its scroller, else the page itself.
 */
export function pageStartOf(page: HTMLElement | null | undefined): HTMLElement | null {
  if (!page) return null;
  return (
    page.querySelector<HTMLElement>(pageStart) ?? page.querySelector<HTMLElement>(pageBody) ?? page
  );
}

/**
 * Moves focus to where a page starts, so a screen reader reads the page that just came in from its
 * title. An element that takes no focus by itself is made focusable by script only (`tabIndex -1`),
 * so it never joins the Tab order. The page doesn't scroll. Returns whether focus moved there.
 */
export function focusPageStart(page: HTMLElement | null | undefined): boolean {
  const target = pageStartOf(page);
  if (!target || !usable(target)) return false;
  if (!focusableByItself(target)) target.tabIndex = -1;
  return focusNow(target);
}

/**
 * Gives focus back to an element that had it, such as the row that pushed a page, once its page is
 * in front again: only while it is still on the page (`within`), not inert and not disabled.
 * Returns whether focus moved there.
 */
export function restoreFocus(
  element: HTMLElement | null | undefined,
  within?: HTMLElement | null,
): boolean {
  if (!element || !usable(element)) return false;
  if (within && !within.contains(element)) return false;
  return focusNow(element);
}

/**
 * Whether moving focus inside `root` takes it from nothing the person is using: focus is already
 * inside it, or on nothing at all.
 */
export function holdsFocus(root: HTMLElement | null | undefined): boolean {
  if (!root || typeof document === "undefined") return false;
  const active = document.activeElement;
  return !active || active === document.body || root.contains(active);
}

function prefixOf(short: readonly string[], long: readonly string[]): boolean {
  return short.length < long.length && short.every((key, index) => long[index] === key);
}

/**
 * Focus for a stack of pages, as iOS and Android move it: when a page is pushed, focus goes to its
 * start (its large title) and the element that pushed it is remembered; when the stack pops back to
 * a page, focus returns to that element, else to the page's start. A reset or replace focuses the
 * new top page's start. Focus moves only while the stack holds it, so a stack out of view never
 * takes it, and nothing moves on the first render. `keys` are the routes' keys, bottom to top;
 * `pageFor` finds a route's page element. Call it after the stack's own layout effects, once the
 * new top page is shown and the others are inert.
 */
export function useStackFocus(
  root: RefObject<HTMLElement | null>,
  keys: readonly string[],
  pageFor: (key: string) => HTMLElement | null | undefined,
): void {
  const before = useRef<readonly string[] | null>(null);
  const origins = useRef(new Map<string, HTMLElement>());
  const frame = useRef(0);

  useLayoutEffect(() => {
    const previous = before.current;
    before.current = keys;
    if (!previous) return;
    for (const key of [...origins.current.keys()]) {
      if (!keys.includes(key)) origins.current.delete(key);
    }
    const top = keys[keys.length - 1];
    const previousTop = previous[previous.length - 1];
    if (top === undefined || top === previousTop) return;
    const container = root.current;
    if (!container || !holdsFocus(container)) return;
    const page = pageFor(top);
    const move = (): boolean => {
      if (prefixOf(previous, keys)) return focusPageStart(page);
      const origin = origins.current.get(top);
      origins.current.delete(top);
      return restoreFocus(origin, page) || focusPageStart(page);
    };
    if (prefixOf(previous, keys) && previousTop !== undefined) {
      const active = document.activeElement;
      const from = pageFor(previousTop);
      if (from && active instanceof HTMLElement && from.contains(active)) {
        origins.current.set(previousTop, active);
      }
    }
    cancelAnimationFrame(frame.current);
    if (move()) return;
    frame.current = requestAnimationFrame(() => {
      if (holdsFocus(root.current)) focusPageStart(pageFor(top));
    });
  });

  useLayoutEffect(() => () => cancelAnimationFrame(frame.current), []);
}
