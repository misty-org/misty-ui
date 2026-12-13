import { useCallback } from "react";

/**
 * The haptics Misty plays, each named for the moment it marks rather than how strong it is, so iOS
 * and Android each play their own feedback for it: `detent` as a picker, a segment or a menu row
 * is passed under the finger, `threshold` and `threshold-off` as a swipe or a pull arms and disarms,
 * `lift` as a long press lifts what was held, `drag-start` as a drag picks something up,
 * `toggle-on` and `toggle-off` as a switch flips, and `success`, `warning` and `error` for what a
 * confirmation turned out to be. Nothing plays on a stack's pop, a tab press, a sheet opening or a
 * sheet settling on a detent.
 */
export type HapticKind =
  | "detent"
  | "threshold"
  | "threshold-off"
  | "lift"
  | "drag-start"
  | "toggle-on"
  | "toggle-off"
  | "success"
  | "warning"
  | "error";

declare global {
  interface Window {
    __mistyHaptics?: (kind: HapticKind) => void;
    __mistyPrepareHaptics?: (kind: HapticKind) => void;
  }
}

/**
 * Plays one haptic through the phone shell (`window.__mistyHaptics`, which Misty's native touch
 * plugin installs). Anywhere else it does nothing. Only at the moments `HapticKind` names.
 */
export function haptic(kind: HapticKind): void {
  if (typeof window === "undefined") return;
  try {
    window.__mistyHaptics?.(kind);
  } catch {}
}

/**
 * Readies the phone's haptic engine for a haptic a gesture may play at a threshold, as the finger
 * lands, so the haptic plays the moment the threshold is passed (`window.__mistyPrepareHaptics`,
 * where the phone shell defines it). Anywhere else it does nothing.
 */
export function prepareHaptic(kind: HapticKind): void {
  if (typeof window === "undefined") return;
  try {
    window.__mistyPrepareHaptics?.(kind);
  } catch {}
}

/**
 * `haptic` for a component: a stable function that plays one haptic through the phone shell and
 * does nothing on a computer. Only at the moments `HapticKind` names, never as decoration.
 */
export function useHaptics(): (kind: HapticKind) => void {
  return useCallback((kind: HapticKind) => haptic(kind), []);
}
