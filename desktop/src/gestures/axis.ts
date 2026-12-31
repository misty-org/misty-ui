/** Which way a gesture moves: across (`x`), up and down (`y`), or either (`both`). */
export type GestureAxis = "x" | "y" | "both";

/**
 * How far a finger moves before a gesture takes the touch, in pixels: past it the gesture locks to
 * one axis. Smaller than the system's own, so a gesture that wants the touch claims it before the
 * page starts to scroll.
 */
export const gestureSlop = 8;

/**
 * Which axis a movement has settled on once it has gone past `slop`, or null while it hasn't. The
 * larger component wins; a tie goes to `y`, so a page keeps scrolling when a finger moves diagonally.
 */
export function lockAxis(dx: number, dy: number, slop = gestureSlop): "x" | "y" | null {
  if (Math.hypot(dx, dy) < slop) return null;
  return Math.abs(dx) > Math.abs(dy) ? "x" : "y";
}

/**
 * Whether a gesture on `axis` should take a movement that settled on `locked`: one that wants
 * either axis takes any, otherwise only its own, and the other is left to the browser's scroll.
 */
export function axisAccepts(axis: GestureAxis, locked: "x" | "y"): boolean {
  return axis === "both" || axis === locked;
}

/** The `touch-action` a surface needs so the browser still scrolls the other way natively. */
export function touchActionFor(axis: GestureAxis): string {
  if (axis === "x") return "pan-y pinch-zoom";
  if (axis === "y") return "pan-x pinch-zoom";
  return "none";
}
