import { prefersReducedMotion } from "../gestures/motion";
import { readDeviceFrame } from "./device_frame";

const scrollers = "[data-slot=stack-page], [data-slot=bottom-sheet-scroll]";
const waitForKeyboard = 1000;

function editable(target: EventTarget | null): target is HTMLElement {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  if (target instanceof HTMLTextAreaElement) return true;
  if (!(target instanceof HTMLInputElement)) return false;
  return !["button", "checkbox", "radio", "range", "submit", "reset", "file", "color"].includes(
    target.type,
  );
}

function spacingStep(): number {
  const value = getComputedStyle(document.documentElement).getPropertyValue("--spacing").trim();
  const parsed = Number.parseFloat(value);
  if (!Number.isFinite(parsed)) return 4.5;
  if (value.endsWith("rem")) {
    const root = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    return parsed * root;
  }
  return parsed;
}

/**
 * Scrolls a focused field inside a stack page or a sheet into view above the keyboard: by how much
 * the keyboard covers it, plus one spacing step. Returns whether it scrolled.
 */
export function revealField(field: HTMLElement, keyboard: number): boolean {
  if (keyboard <= 0) return false;
  const scroller = field.closest<HTMLElement>(scrollers);
  if (!scroller) return false;
  const visibleBottom = window.innerHeight - keyboard;
  const overlap = field.getBoundingClientRect().bottom - visibleBottom;
  if (overlap <= 0) return false;
  scroller.scrollBy({
    top: overlap + spacingStep(),
    behavior: prefersReducedMotion() ? "auto" : "smooth",
  });
  return true;
}

/**
 * Keeps a field the person focuses on a touch screen clear of the keyboard: once the keyboard's
 * frame arrives (from Misty's phone shell, or the browser's visual viewport), the stack page or
 * sheet holding the field scrolls by how much the keyboard covers it, plus one spacing step.
 * Installed once by a touch-root `FormFactorProvider`. Returns what stops it.
 */
export function installRevealFocused(): () => void {
  if (typeof window === "undefined") return () => {};
  let pending: (() => void) | null = null;
  const cancel = () => {
    pending?.();
    pending = null;
  };
  const onFocus = (event: FocusEvent) => {
    cancel();
    const field = event.target;
    if (!editable(field) || !field.closest(scrollers)) return;
    const reveal = () => {
      if (document.activeElement !== field) return true;
      return revealField(field, readDeviceFrame().keyboard);
    };
    if (readDeviceFrame().keyboard > 0) {
      const frame = requestAnimationFrame(() => reveal());
      pending = () => cancelAnimationFrame(frame);
      return;
    }
    const onFrame = () => {
      if (readDeviceFrame().keyboard <= 0) return;
      cancel();
      reveal();
    };
    const timer = window.setTimeout(cancel, waitForKeyboard);
    window.addEventListener("misty:frame", onFrame);
    window.visualViewport?.addEventListener("resize", onFrame);
    pending = () => {
      window.clearTimeout(timer);
      window.removeEventListener("misty:frame", onFrame);
      window.visualViewport?.removeEventListener("resize", onFrame);
    };
  };
  document.addEventListener("focusin", onFocus);
  return () => {
    cancel();
    document.removeEventListener("focusin", onFocus);
  };
}
