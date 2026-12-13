import { createContext, useContext, useEffect, type ReactNode } from "react";
import { followViewportKeyboard } from "../touch/device_frame";
import { installRevealFocused } from "../touch/reveal_focused";
import { TouchPlatformContext, detectTouchPlatform, type TouchPlatform } from "./touch_platform";

export type { TouchPlatform } from "./touch_platform";

/** What Misty is drawn for: a computer with a pointer (`desktop`) or a phone's touch screen (`touch`). */
export type FormFactor = "desktop" | "touch";

const FormFactorContext = createContext<FormFactor>("desktop");

/**
 * Which form factor this device is, from the screen itself: `touch` where there is no hover and
 * the pointer is a finger, `desktop` everywhere else (a laptop with a touch screen included).
 */
export function detectFormFactor(): FormFactor {
  if (typeof window === "undefined" || !window.matchMedia) return "desktop";
  return window.matchMedia("(hover: none) and (pointer: coarse)").matches ? "touch" : "desktop";
}

/**
 * Sets the form factor once, at the root, so every shared component draws itself for it: on
 * `touch`, dialogs become bottom sheets, menus action sheets, a row's tools swipe actions and
 * tooltips nothing, while features keep writing `<Dialog>`, `<DropdownMenu>` and `<FramedPage>`
 * once. At the root (the default) it marks `<html>` with `data-form-factor` for the touch styles;
 * `scope="local"` marks only what it wraps, for a touch preview beside desktop pieces (the design
 * docs). Without a provider everything is `desktop`, as it always was. A touch root in a plain
 * browser also keeps `--keyboard-h` current from the visual viewport, which Misty's phone shell
 * otherwise reports itself, and a touch root keeps a focused field clear of the keyboard by scrolling
 * the page or sheet that holds it. On `touch` it also says which phone's ways the touch pieces follow
 * (`platform`: iOS's or Android's back, motion, sheets and touch sizes), marked as `data-platform`
 * beside `data-form-factor`; left out, it is the one Misty's phone shell reports
 * (`window.__mistyPlatform`), else read from the browser. Features never branch on it.
 */
export function FormFactorProvider({
  value,
  platform,
  scope = "root",
  children,
}: {
  value: FormFactor;
  platform?: TouchPlatform;
  scope?: "root" | "local";
  children: ReactNode;
}) {
  const touchPlatform = value === "touch" ? (platform ?? detectTouchPlatform()) : null;
  useEffect(() => {
    if (scope !== "root" || typeof document === "undefined") return;
    const root = document.documentElement;
    const previous = root.dataset.formFactor;
    const previousPlatform = root.dataset.platform;
    root.dataset.formFactor = value;
    if (touchPlatform) root.dataset.platform = touchPlatform;
    else delete root.dataset.platform;
    const stopKeyboard = value === "touch" ? followViewportKeyboard() : () => {};
    const stopReveal = value === "touch" ? installRevealFocused() : () => {};
    return () => {
      stopKeyboard();
      stopReveal();
      if (previous === undefined) delete root.dataset.formFactor;
      else root.dataset.formFactor = previous;
      if (previousPlatform === undefined) delete root.dataset.platform;
      else root.dataset.platform = previousPlatform;
    };
  }, [value, touchPlatform, scope]);
  return (
    <FormFactorContext.Provider value={value}>
      <TouchPlatformContext.Provider value={touchPlatform}>
        {scope === "local" ? (
          <div
            data-form-factor={value}
            data-platform={touchPlatform ?? undefined}
            className="contents"
          >
            {children}
          </div>
        ) : (
          children
        )}
      </TouchPlatformContext.Provider>
    </FormFactorContext.Provider>
  );
}

/** The form factor the nearest `FormFactorProvider` set: `desktop` without one. */
export function useFormFactor(): FormFactor {
  return useContext(FormFactorContext);
}

/** Whether the shared components are drawn for a touch screen here. */
export function useTouch(): boolean {
  return useContext(FormFactorContext) === "touch";
}
