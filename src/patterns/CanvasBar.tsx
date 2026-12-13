import * as React from "react";
import { cn } from "../class_names";
import { popupSurfaceClass } from "../overlays/popup_styles";

/**
 * A bar of controls floating over a canvas the person draws on, as a whiteboard's are: its tools
 * along the bottom (or down the left edge with `orientation="vertical"`), its zoom in a corner, the
 * options for the shapes picked just above them, a person being followed. It wears the popup's own
 * edge and fill, so it reads over any drawing. Its controls are IconButtons (and the odd Button),
 * groups set apart by `CanvasBarGap`. The caller places it over the canvas. Only over a canvas
 * (a board, a picture being marked up); a page's own toolbar is an `ActionBar` in a `FramedBar`,
 * and the bar over picked text is a `FormatBar`.
 */
export const CanvasBar = React.forwardRef<
  HTMLDivElement,
  {
    /** What the bar holds, for screen readers: "Board tools", "Zoom". */
    label: string;
    orientation?: "horizontal" | "vertical";
    /** `toolbar` (the default) for controls, `group` for a few that belong together. */
    role?: "toolbar" | "group";
    children: React.ReactNode;
    /** Layout only: where the bar sits over the canvas. */
    className?: string;
    style?: React.CSSProperties;
    onKeyDown?: React.KeyboardEventHandler<HTMLDivElement>;
    onPointerDown?: React.PointerEventHandler<HTMLDivElement>;
  }
>(function CanvasBar({ label, orientation = "horizontal", role = "toolbar", children, className, style, onKeyDown, onPointerDown }, ref) {
  return (
    <div
      ref={ref}
      role={role}
      aria-label={label}
      aria-orientation={role === "toolbar" ? orientation : undefined}
      data-slot="canvas-bar"
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      style={style}
      className={cn(
        popupSurfaceClass,
        "flex items-center gap-0.5 p-1",
        orientation === "vertical" && "flex-col",
        className,
      )}
    >
      {children}
    </div>
  );
});

/** The space between two groups of a CanvasBar's controls: no line, a step apart. */
export function CanvasBarGap({ orientation = "horizontal" }: { orientation?: "horizontal" | "vertical" }) {
  return <span aria-hidden className={orientation === "vertical" ? "h-1.5 shrink-0" : "w-1.5 shrink-0"} />;
}
