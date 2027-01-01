import type { HTMLAttributes, Ref } from "react";
import { cn } from "../classNames";

const paneFrameClass = cn(
  "misty-pane-frame relative isolate overflow-clip",
  "[--pane-chrome:var(--misty-window-chrome,var(--misty-theme-workspace))]",
  "pt-[var(--pane-seam-top)] pr-[var(--pane-seam-right)]",
  "pb-[var(--pane-seam-bottom)] pl-[var(--pane-seam-left)]",
);

export interface PaneFrameProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
  /** Remove the seam and corners where a contiguous sidebar and page meet. */
  joinedSide?: "left" | "right";
  /** Round the outer corners where the window frame meets the navigation rail. */
  railSide?: "left" | "right";
}

/**
 * A pane set into the window's chrome, for the window's tab panels: the one inset panel the work
 * sits on. It keeps a margin of chrome around what it holds, `--pane-seam-top/right/bottom/left`
 * wide (the shell's geometry writes them), rounds the corners into the chrome (`--pane-corner-*`)
 * and draws the panel's hairline edge just inside that margin (`--pane-edge`, a color), all above
 * whatever is inside (`--layer-pane-corners`, `--layer-pane-seams`), so native pages and toolbars
 * stay within the curve. A side whose margin is 0 runs flush into the window's edge with no hairline
 * along it (its corners are 0 there too), as the work meets the window's far edge. The pane itself
 * stays transparent, since a native page may show through it: only the margin and the corners
 * are painted, in `--misty-window-chrome`. A hidden pane that keeps its layout (`data-tab-kept`)
 * draws neither. Hide what it holds with `content-visibility: hidden`, which also stops every
 * animation in it, so a spinner in a hidden tab never keeps the window redrawing.
 */
export function PaneFrame({
  className,
  ref,
  joinedSide,
  railSide,
  ...props
}: PaneFrameProps) {
  return (
    <div
      ref={ref}
      data-slot="pane-frame"
      className={cn(
        paneFrameClass,
        joinedSide === "left" &&
          "[--pane-seam-left:0px] [--pane-corner-top-left:0px] [--pane-corner-bottom-left:0px]",
        joinedSide === "right" &&
          "[--pane-seam-right:0px] [--pane-corner-top-right:0px] [--pane-corner-bottom-right:0px]",
        railSide === "left" &&
          "[--pane-seam-left:var(--hairline)] [--pane-corner-top-left:calc(var(--pane-radius,0.75rem)+var(--pane-seam-top,0px))] [--pane-corner-bottom-left:0px]",
        railSide === "right" &&
          "[--pane-seam-right:var(--hairline)] [--pane-corner-top-right:calc(var(--pane-radius,0.75rem)+var(--pane-seam-top,0px))] [--pane-corner-bottom-right:0px]",
        className,
      )}
      {...props}
    />
  );
}
