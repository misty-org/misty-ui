import { useEffect, useState } from "react";
import type { MoverAnimation } from "../gestures/motion";
import { keyboardSpring, springCurve } from "../gestures/spring";
import { detectTouchPlatform } from "../lib/touch_platform";

/** The type roles, each sized by the frame on a phone so text follows the system's text size. */
export type TextRole =
  "micro" | "caption" | "meta" | "control" | "body" | "page" | "title" | "display";

/** Each type role's own size in px, before the system's text size scales it. */
export const baseTextSizes: Readonly<Record<TextRole, number>> = {
  micro: 12,
  caption: 13,
  meta: 14,
  control: 15,
  body: 16,
  page: 17,
  title: 20,
  display: 26,
};

/** Whether the phone can show Misty's notices while Misty is closed, as its shell reports it. */
export type PushCapability = "not-asked" | "ready" | "needs-distributor" | "denied";

/**
 * Where the phone's screen can be drawn on and how the person set it up, in CSS pixels: the safe
 * area's insets on each side, how much of the page's bottom the on-screen keyboard covers and how
 * long and on which curve it moves there, the system's edge-gesture areas at the sides, each type
 * role's size at the system's text size, Bold Text, Increase Contrast, cross-fade and reduced
 * motion, how long a long press takes, the system's major version and whether notices can come
 * while Misty is closed. `seq` orders the reports.
 */
export type DeviceFrame = {
  seq: number;
  top: number;
  right: number;
  bottom: number;
  left: number;
  keyboard: number;
  keyboardMs: number;
  keyboardCurve: "ios" | "android";
  gestureLeft: number;
  gestureRight: number;
  textSizes: Record<TextRole, number>;
  boldText: boolean;
  contrast: "standard" | "more";
  crossFade: boolean;
  reduceMotion: boolean;
  longPressMs: number;
  osMajor: number;
  push: PushCapability;
};

declare global {
  interface Window {
    __mistyTouch?: boolean;
    __mistyFrame?: DeviceFrame;
  }
}

function emptyFrame(): DeviceFrame {
  return {
    seq: 0,
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    keyboard: 0,
    keyboardMs: 0,
    keyboardCurve: detectTouchPlatform() === "android" ? "android" : "ios",
    gestureLeft: 0,
    gestureRight: 0,
    textSizes: { ...baseTextSizes },
    boldText: false,
    contrast: "standard",
    crossFade: false,
    reduceMotion: false,
    longPressMs: 400,
    osMajor: 0,
    push: "not-asked",
  };
}

const empty = emptyFrame();

function cssInset(name: string): number {
  if (typeof document === "undefined") return 0;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name);
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

/** How much of the window the on-screen keyboard covers in a browser, from its visual viewport. */
export function viewportKeyboard(): number {
  if (typeof window === "undefined" || !window.visualViewport) return 0;
  const viewport = window.visualViewport;
  return Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop));
}

/**
 * The device's frame as it is now: what Misty's phone shell last reported (`window.__mistyFrame`),
 * or in a browser the safe-area insets the page's CSS holds and the keyboard its visual viewport
 * leaves out.
 */
export function readDeviceFrame(): DeviceFrame {
  if (typeof window === "undefined") return empty;
  if (window.__mistyFrame) return { ...empty, ...window.__mistyFrame };
  return {
    ...emptyFrame(),
    top: cssInset("--inset-top"),
    right: cssInset("--inset-right"),
    bottom: cssInset("--inset-bottom"),
    left: cssInset("--inset-left"),
    keyboard: viewportKeyboard(),
  };
}

function same(a: DeviceFrame, b: DeviceFrame) {
  const keys = Object.keys(a) as Array<keyof DeviceFrame>;
  return keys.every((key) => {
    if (key === "seq") return true;
    if (key === "textSizes") {
      return (Object.keys(baseTextSizes) as TextRole[]).every(
        (role) => a.textSizes[role] === b.textSizes[role],
      );
    }
    return a[key] === b[key];
  });
}

/**
 * The device's frame, kept current: the phone shell's `misty:frame` reports, or the browser's
 * visual viewport as the keyboard comes and goes. The same values live as CSS variables
 * (`--inset-top`, `--inset-right`, `--inset-bottom`, `--inset-left`, `--keyboard-h`), so most
 * pieces never need this hook; it is for what must move by the keyboard in code.
 */
export function useDeviceFrame(enabled = true): DeviceFrame {
  const [frame, setFrame] = useState<DeviceFrame>(() => (enabled ? readDeviceFrame() : empty));
  useEffect(() => {
    if (typeof window === "undefined" || !enabled) return;
    const update = () => {
      const next = readDeviceFrame();
      setFrame((current) => (same(current, next) ? current : next));
    };
    update();
    window.addEventListener("misty:frame", update);
    window.visualViewport?.addEventListener("resize", update);
    window.visualViewport?.addEventListener("scroll", update);
    return () => {
      window.removeEventListener("misty:frame", update);
      window.visualViewport?.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("scroll", update);
    };
  }, [enabled]);
  return frame;
}

/**
 * How much of the page's bottom the on-screen keyboard covers now, in px: 0 while it is down, and
 * always 0 while `enabled` is off (on a computer).
 */
export function useKeyboardInset(enabled = true): number {
  return useDeviceFrame(enabled).keyboard;
}

let keyboardCurve: ((progress: number) => number) | undefined;

/**
 * How something that rides on the keyboard moves (a sheet, a composer, a notice): over the time the
 * keyboard says it takes, on iOS's keyboard spring or Android's emphasized easing, so it moves with
 * the keyboard rather than after it. Hand it to a `Mover`'s `animate` with the keyboard's height.
 */
export function keyboardMotion(
  frame: Pick<DeviceFrame, "keyboardMs" | "keyboardCurve">,
): MoverAnimation {
  const duration = frame.keyboardMs > 0 ? frame.keyboardMs : 250;
  if (frame.keyboardCurve === "android") return { tween: { duration, easing: "emphasized" } };
  keyboardCurve ??= springCurve(keyboardSpring);
  return { tween: { duration, easing: keyboardCurve } };
}

/**
 * Keeps `--keyboard-h` current in a plain browser, where no phone shell reports the keyboard: from
 * the visual viewport as it shrinks under the keyboard. Inside Misty's phone shell it does nothing,
 * since the shell writes the variable itself. Returns what stops it.
 */
export function followViewportKeyboard(): () => void {
  if (typeof window === "undefined" || window.__mistyTouch || !window.visualViewport) {
    return () => {};
  }
  const viewport = window.visualViewport;
  const root = document.documentElement;
  const write = () => root.style.setProperty("--keyboard-h", `${viewportKeyboard()}px`);
  write();
  viewport.addEventListener("resize", write);
  viewport.addEventListener("scroll", write);
  return () => {
    viewport.removeEventListener("resize", write);
    viewport.removeEventListener("scroll", write);
    root.style.removeProperty("--keyboard-h");
  };
}
