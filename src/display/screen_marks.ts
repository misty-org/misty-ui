/**
 * The looks of marks Misty draws over whatever is on screen, from a transparent window of its
 * own that floats over another app or the desktop: the pointer an agent acts with, its click's
 * ripple and the glow around the screen it works on. The theme doesn't reach what is under them,
 * so their colors are fixed. They are class strings because those windows build some marks as
 * they go (`box.className = screenMarkClass.ripple`); in JSX they go in `className` beside the
 * mark's own layout.
 */
export const screenMarkClass = {
  /** A pointer's arrow (an SVG path): white with a dark edge. */
  pointer: "fill-art-white stroke-art-ink stroke-2 [stroke-linejoin:round]",
  /** A click's ripple (an SVG circle), spreading out from the pointer's tip once. */
  ripple:
    "fill-none stroke-white/80 stroke-2 animate-[misty-ripple_0.6s_ease-out_forwards] " +
    "motion-reduce:animate-none motion-reduce:opacity-0",
  /** The glow around the edges of a screen Misty is working on. */
  edgeGlow:
    "shadow-[inset_0_0_0_0.125rem_rgb(255_255_255/0.55),inset_0_0_3rem_0.5rem_rgb(255_255_255/0.18)]",
  /** The same glow, quieter, while Misty waits on the person. */
  edgeGlowQuiet:
    "shadow-[inset_0_0_0_1px_rgb(255_255_255/0.35),inset_0_0_1.5rem_0.125rem_rgb(255_255_255/0.08)]",
  /** Something drawn over the desktop that takes keyboard focus: no ring or outline, ever. */
  focusRing: "outline-none",
} as const;
