import { useEffect, useLayoutEffect, useMemo, useRef, type Ref, type RefObject } from "react";
import { arena, type ArenaMember } from "../gestures/arena";
import { gestureSlop } from "../gestures/axis";
import { prefersReducedMotion } from "../gestures/motion";
import { useTouch } from "../lib/FormFactor";
import { useTouchPlatform, type TouchPlatform } from "../lib/touch_platform";

/** Which wash a press draws on iOS: a row's (`--color-row-active`) or a control's. */
export type PressKind = "row" | "control";

export type PressOptions = {
  kind: PressKind;
  /**
   * Whether it sits in something that scrolls, where the press waits `pressDelay` before it shows
   * so a finger that starts a scroll doesn't flash the row. Left out, it is read from the page as
   * the finger lands.
   */
  inScroller?: boolean;
  enabled?: boolean;
};

/** How long a press inside a scroller waits before it shows: UIKit's and Android's tap timeout. */
export const pressDelay = 100;

const rippleGrow = 225;
const rippleFade = 150;
const leaveMargin = gestureSlop;

const held = new WeakSet<Element>();
const ripples = new WeakMap<Element, HTMLElement>();

function platformOf(element: Element, fallback: TouchPlatform | null): TouchPlatform | null {
  const marked = element.closest<HTMLElement>("[data-platform]")?.dataset.platform;
  if (marked === "ios" || marked === "android") return marked;
  return fallback;
}

function scrolls(node: Element): boolean {
  const style = getComputedStyle(node);
  const y = /(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight;
  const x = /(auto|scroll)/.test(style.overflowX) && node.scrollWidth > node.clientWidth;
  return x || y;
}

function inScroller(element: Element): boolean {
  for (let node = element.parentElement; node; node = node.parentElement) {
    if (node === document.documentElement || node === document.body) break;
    if (scrolls(node)) return true;
  }
  const page = document.scrollingElement;
  return Boolean(page && page.scrollHeight > page.clientHeight);
}

function disabled(element: Element): boolean {
  return element.matches(":disabled, [aria-disabled='true'], [data-disabled]");
}

function spawnRipple(element: HTMLElement, x: number, y: number) {
  ripples.get(element)?.remove();
  const box = element.getBoundingClientRect();
  const left = x - box.left;
  const top = y - box.top;
  const radius = Math.hypot(Math.max(left, box.width - left), Math.max(top, box.height - top));
  const frame = document.createElement("span");
  frame.setAttribute("data-slot", "press-ripple");
  frame.setAttribute("aria-hidden", "true");
  if (prefersReducedMotion()) frame.setAttribute("data-instant", "");
  const wave = document.createElement("span");
  wave.setAttribute("data-slot", "press-ripple-wave");
  wave.style.width = `${radius * 2}px`;
  wave.style.height = `${radius * 2}px`;
  wave.style.left = `${left - radius}px`;
  wave.style.top = `${top - radius}px`;
  frame.append(wave);
  element.append(frame);
  ripples.set(element, frame);
}

function fadeRipple(element: HTMLElement) {
  const frame = ripples.get(element);
  if (!frame) return;
  ripples.delete(element);
  if (frame.hasAttribute("data-instant")) {
    frame.remove();
    return;
  }
  frame.setAttribute("data-leaving", "");
  window.setTimeout(() => frame.remove(), rippleGrow + rippleFade);
}

function show(element: HTMLElement, platform: TouchPlatform | null, x: number, y: number) {
  element.setAttribute("data-pressed", "");
  if (platform === "android") spawnRipple(element, x, y);
}

function clear(element: HTMLElement) {
  if (held.has(element)) return;
  element.removeAttribute("data-pressed");
  fadeRipple(element);
}

/**
 * Keeps the pressed look on what was pressed (the nearest `[data-press]` around `target`) after the
 * press itself has ended or another gesture took it: a row held by its long-press menu on Android,
 * or the row that pushed a page until the page comes back. Returns what lets it go, which fades it.
 */
export function holdPressed(target: Element | null): () => void {
  const element = target?.closest<HTMLElement>("[data-press]");
  if (!element) return () => {};
  held.add(element);
  element.setAttribute("data-pressed", "");
  return () => {
    held.delete(element);
    clear(element);
  };
}

/**
 * Press feedback on a touch screen, for the element in `ref`: it marks the element `data-press`
 * (`row` or `control`) and sets `data-pressed` while a finger is on it, after `pressDelay` inside a
 * scroller. On iOS the stylesheet draws the row's or control's wash, which fades on release; on
 * Android a neutral ripple grows from the touch point. It lets go when the finger lifts, slides
 * off, the press is cancelled, or another gesture (a swipe, a long press, a scroll) takes the
 * touch. A press inside a nested pressable is that one's. On a computer it does nothing.
 */
export function usePressFeedback(ref: RefObject<HTMLElement | null>, options: PressOptions): void {
  const touch = useTouch();
  const platform = useTouchPlatform();
  const enabled = touch && (options.enabled ?? true);
  const { kind } = options;
  const scroller = options.inScroller;
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || !enabled) return;
    element.setAttribute("data-press", kind);
    return () => {
      element.removeAttribute("data-press");
      element.removeAttribute("data-pressed");
      fadeRipple(element);
    };
  }, [ref, enabled, kind]);
  useEffect(() => {
    const element = ref.current;
    if (!element || !enabled) return;
    let pointerId = -1;
    let timer: number | undefined;
    let box: DOMRect | null = null;
    let at = { x: 0, y: 0 };
    let shownNow = false;
    const wait = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = undefined;
    };
    const reveal = () => {
      timer = undefined;
      shownNow = true;
      show(element, platformOf(element, platform), at.x, at.y);
    };
    const finish = () => {
      wait();
      pointerId = -1;
      if (!shownNow) return;
      shownNow = false;
      clear(element);
    };
    const release = () => {
      if (timer === undefined) {
        finish();
        return;
      }
      wait();
      reveal();
      pointerId = -1;
      requestAnimationFrame(() => requestAnimationFrame(() => finish()));
    };
    const member: ArenaMember = {
      state: "failed",
      requireFail: [],
      preventScroll: false,
      move(event) {
        if (event.pointerId !== pointerId || !box) return;
        const off =
          event.clientX < box.left - leaveMargin ||
          event.clientX > box.right + leaveMargin ||
          event.clientY < box.top - leaveMargin ||
          event.clientY > box.bottom + leaveMargin;
        if (off) finish();
      },
      win() {},
      lose() {
        wait();
        pointerId = -1;
        if (!shownNow) return;
        shownNow = false;
        queueMicrotask(() => clear(element));
      },
      end(_event, cancelled) {
        if (cancelled) finish();
        else release();
      },
    };
    arena.install();
    const down = (event: PointerEvent) => {
      if (!event.isPrimary || event.pointerType === "mouse") return;
      const target = event.target instanceof Element ? event.target : null;
      if (!target || target.closest("[data-press]") !== element || disabled(element)) return;
      finish();
      pointerId = event.pointerId;
      at = { x: event.clientX, y: event.clientY };
      box = element.getBoundingClientRect();
      arena.join(member, event);
      if (member.state === "failed") return;
      if (scroller ?? inScroller(element)) timer = window.setTimeout(reveal, pressDelay);
      else reveal();
    };
    element.addEventListener("pointerdown", down);
    return () => {
      element.removeEventListener("pointerdown", down);
      wait();
      if (member.state === "possible") arena.fail(member);
    };
  }, [ref, enabled, platform, scroller]);
}

/**
 * A component's own ref for its press feedback, joined with the ref it was handed: `own` for
 * `usePressFeedback`, `ref` for the element.
 */
export function usePressRef<T extends HTMLElement>(
  forwarded: Ref<T> | undefined,
): { own: RefObject<T | null>; ref: (node: T | null) => void } {
  const own = useRef<T | null>(null);
  const ref = useMemo(
    () => (node: T | null) => {
      own.current = node;
      if (typeof forwarded === "function") forwarded(node);
      else if (forwarded) (forwarded as RefObject<T | null>).current = node;
    },
    [forwarded],
  );
  return { own, ref };
}
