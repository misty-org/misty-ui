import type { CSSProperties, MouseEvent, ReactNode } from "react";
import { cn } from "../class_names";
import { CompactControls } from "../controls/RowContext";
import {
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuContent,
} from "../overlays/ContextMenu";
import { SidewaysScroll } from "./SidewaysScroll";

export type StatusBarSurfaceProps = {
  /** Adaptive provider chips. This group gets the free space and measures its own width. */
  usage?: ReactNode;
  /** Centered strip between the leading and trailing edges. */
  center?: ReactNode;
  /** Always visible after the scroll strip, for updates or work needing attention. */
  attention?: ReactNode;
  /** Shared visibility menu, including the gaps between the two groups. */
  menu?: ReactNode;
  /** Workspace information and actions at the leading edge. */
  start?: ReactNode;
  /** Host status and controls at the trailing edge. */
  end?: ReactNode;
  /** The accessible name of the whole strip. */
  "aria-label"?: string;
  className?: string;
  style?: CSSProperties;
};

// Portals bubble through React. A right-click in a terminal, diff or provider
// panel belongs to that surface, even though this bar owns its trigger.
function keepLocalMenu(event: MouseEvent<HTMLDivElement>) {
  const target = event.target;
  if (
    !(target instanceof Node) ||
    !event.currentTarget.contains(target) ||
    (target instanceof Element &&
      target.closest(
        "input, textarea, [contenteditable=true], [data-status-bar-context-menu-exempt]",
      ))
  ) {
    event.stopPropagation();
  }
}

/**
 * A control-height status bar along the bottom of the workspace. Both ends stay on one
 * line and scroll independently with the wheel when space runs out. Supply a
 * CustomizableBar at each end for drag ordering and visibility menus.
 */
export function StatusBarSurface({
  start,
  center,
  end,
  usage,
  attention,
  menu,
  "aria-label": label = "Status bar",
  className,
  style,
}: StatusBarSurfaceProps) {
  const leading = (
    <>
      {usage && (
        <div
          onContextMenu={keepLocalMenu}
          data-slot="status-usage"
          className="flex min-w-10 flex-1 items-center gap-(--ui-row-gap) self-stretch"
        >
          {usage}
        </div>
      )}
      {start != null && (
        <SidewaysScroll
          onContextMenu={keepLocalMenu}
          className={cn(
            "self-stretch",
            usage ? "max-w-[30%] flex-initial" : "flex-auto",
          )}
        >
          <div className="flex w-max min-w-full flex-none items-center gap-(--ui-row-gap) self-stretch">
            {start}
          </div>
        </SidewaysScroll>
      )}
    </>
  );
  const trailing = (
    <>
      {end != null && (
        <SidewaysScroll
          onContextMenu={keepLocalMenu}
          className={cn("flex-initial self-stretch", !center && "ml-auto")}
        >
          <div className="flex w-max min-w-full flex-none items-center justify-end gap-(--ui-row-gap) self-stretch">
            {end}
          </div>
        </SidewaysScroll>
      )}
      {attention && (
        <div
          onContextMenu={keepLocalMenu}
          data-slot="status-attention"
          className="flex shrink-0 items-center gap-(--ui-row-gap) empty:hidden"
        >
          {attention}
        </div>
      )}
    </>
  );
  const surface = (
    <div
      data-slot="status-bar-surface"
      role="status"
      aria-label={label}
      aria-live="off"
      style={style}
      className={cn(
        "relative flex h-(--ui-bottom-bar) min-w-0 shrink-0 items-center gap-(--ui-row-gap) overflow-clip pl-[var(--pane-seam-left,var(--ui-bar-inset))] pr-[var(--pane-seam-right,var(--ui-bar-inset))]",
        "border-t border-charcoal-border bg-window-chrome text-caption text-cream-muted",
        "whitespace-nowrap select-none [overflow-clip-margin:3px]",
        className,
      )}
    >
      <CompactControls>
        {center ? (
          <>
            <div className="flex min-w-0 flex-1 items-center gap-(--ui-row-gap) self-stretch">
              {leading}
            </div>
            <div
              onContextMenu={keepLocalMenu}
              data-slot="status-center"
              className="flex shrink-0 items-center justify-center gap-(--ui-row-gap) empty:hidden"
            >
              {center}
            </div>
            <div className="flex min-w-0 flex-1 items-center justify-end gap-(--ui-row-gap) self-stretch">
              {trailing}
            </div>
          </>
        ) : (
          <>
            {leading}
            {trailing}
          </>
        )}
      </CompactControls>
    </div>
  );
  if (!menu) return surface;
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{surface}</ContextMenuTrigger>
      <ContextMenuContent className="min-w-48">{menu}</ContextMenuContent>
    </ContextMenu>
  );
}
