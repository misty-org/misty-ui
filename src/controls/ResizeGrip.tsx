import * as React from "react";
import { cn } from "../class_names";
import { Tooltip } from "../overlays/Tooltip";

/**
 * The handle that sizes a block in a document by dragging, laid over the block's edge: `bottom`
 * runs along its foot for a height (an inline PDF's), `corner` sits in its bottom-right corner for
 * a width (a picture's). It shows while the block is hovered or the handle holds focus (the
 * block is a `group/resize`), and brightens under the pointer. The caller does the drag
 * (`onPointerDown`) and the arrow keys (`onKeyDown`); `label` names it and what it is now
 * ("Image width, 60 percent"), and its tooltip says to drag. Not for the seam between a page's
 * columns, which is FramedPage's, or between panes, which is `SplitHandle`.
 */
export const ResizeGrip = React.forwardRef<
  HTMLButtonElement,
  {
    label: string;
    placement: "bottom" | "corner";
    onPointerDown(event: React.PointerEvent<HTMLButtonElement>): void;
    onKeyDown?(event: React.KeyboardEvent<HTMLButtonElement>): void;
  }
>(({ label, placement, onPointerDown, onKeyDown }, ref) => (
  <Tooltip content="Drag to resize">
    <button
      ref={ref}
      type="button"
      data-slot="resize-grip"
      aria-label={label}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      className={cn(
        "absolute z-[var(--stack-float)] grid place-items-center opacity-0 outline-none transition-opacity",
        "group-hover/resize:opacity-100 focus-visible:opacity-100",
        placement === "bottom"
          ? "inset-x-0 bottom-0 h-3 cursor-row-resize"
          : "right-1 bottom-1 size-4 cursor-nwse-resize rounded-sm border border-pane bg-cream-muted hover:bg-cream-bright",
      )}
    >
      {placement === "bottom" ? <span className="h-1 w-9 rounded-sm bg-cream-muted" /> : null}
    </button>
  </Tooltip>
));
ResizeGrip.displayName = "ResizeGrip";
