import type { DragEventHandler, MouseEventHandler, ReactNode } from "react";
import { Folder } from "lucide-react";
import { cn } from "../class_names";
import { Pressable } from "../controls/Pressable";
import { countText } from "../display/CountMark";
import { IndicatorDot } from "../display/IndicatorDot";
import { Tooltip } from "../overlays/Tooltip";

export type SpaceRailDropPosition = "before" | "after" | "inside";

/**
 * The window's vertical rail at its edge: an optional place at the top (`start`) set off by a short
 * hairline (`SpaceRailDivider`), then the person's Spaces and Space groups scrolling in the middle
 * (`children`, ending in New Space), and an optional foot (`end`). It paints no fill or border of
 * its own so it reads as part of the window's chrome beside the sidebar, and stays put while the
 * sidebar is hidden. Each entry is a `SpaceRailItem` or `SpaceRailGroup`.
 */
export function SpaceRail(props: {
  label: string;
  start?: ReactNode;
  end?: ReactNode;
  children: ReactNode;
  className?: string;
  onDragOver?: DragEventHandler<HTMLDivElement>;
  onDrop?: DragEventHandler<HTMLDivElement>;
}) {
  return (
    <nav
      aria-label={props.label}
      data-slot="space-rail"
      className={cn("flex h-full w-14 shrink-0 flex-col items-center", props.className)}
    >
      {props.start ? (
        <div className="flex w-full shrink-0 flex-col items-center gap-2">
          {props.start}
          <SpaceRailDivider />
        </div>
      ) : null}
      <div
        className={cn(
          "scrollbar-none flex min-h-0 w-full flex-1 flex-col items-center gap-2 overflow-y-auto pb-2",
          props.start ? "pt-2" : "pt-1.5",
        )}
        onDragOver={props.onDragOver}
        onDrop={props.onDrop}
      >
        {props.children}
      </div>
      {props.end ? (
        <div className="flex w-full shrink-0 flex-col items-center gap-2 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          {props.end}
        </div>
      ) : null}
    </nav>
  );
}

/** The short hairline on a SpaceRail separating its `start` place from the Spaces list. */
export function SpaceRailDivider() {
  return <span aria-hidden="true" className="h-px w-6 shrink-0 bg-charcoal-border" />;
}

const railOutlineClass = cn(
  "outline outline-1 outline-offset-2 outline-transparent transition-[outline-color,color,background-color]",
  "data-[drop-target]:outline-cream-bright",
);

function DropLine({ position }: { position?: SpaceRailDropPosition | null }) {
  if (position !== "before" && position !== "after") return null;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute left-1/2 z-10 h-0.5 w-8 -translate-x-1/2 rounded-full bg-cream-bright",
        position === "before" ? "-top-1.5" : "-bottom-1.5",
      )}
    />
  );
}

/**
 * One place on a SpaceRail, such as a Space avatar, New Space or Personal Home. Pictures brighten
 * on selection, focus and hover. Set `dimWhenIdle={false}` to keep a logo at full opacity.
 * `count` shows a quiet grey numbered `IndicatorDot` (unread messages, mentions,
 * invitations); `state` shows a status dot (`waiting`, `working`, `results`) when no count is shown.
 */
export function SpaceRailItem(props: {
  label: string;
  selected?: boolean;
  /** Dim inactive pictures until hovered or focused. */
  dimWhenIdle?: boolean;
  compact?: boolean;
  count?: number;
  state?: "waiting" | "working" | "results";
  tooltipSide?: "left" | "right";
  dropPosition?: SpaceRailDropPosition | null;
  draggable?: boolean;
  onSelect: MouseEventHandler<HTMLButtonElement>;
  onContextMenu?: MouseEventHandler<HTMLButtonElement>;
  onDragStart?: DragEventHandler<HTMLButtonElement>;
  onDragOver?: DragEventHandler<HTMLButtonElement>;
  onDragLeave?: DragEventHandler<HTMLButtonElement>;
  onDrop?: DragEventHandler<HTMLButtonElement>;
  onDragEnd?: DragEventHandler<HTMLButtonElement>;
  children: ReactNode;
  [key: `data-${string}`]: string | undefined;
}) {
  const {
    label,
    selected,
    dimWhenIdle = true,
    compact,
    count: waitingCount,
    state,
    tooltipSide = "right",
    dropPosition,
    draggable,
    onSelect,
    onContextMenu,
    onDragStart,
    onDragOver,
    onDragLeave,
    onDrop,
    onDragEnd,
    children,
    ...data
  } = props;
  const count = waitingCount ?? 0;
  const name = count > 0 ? `${label}, ${countText(count)} unread` : label;
  const mark = count > 0 ? { count } : state ? { state } : null;
  return (
    <div className="relative flex shrink-0 items-center justify-center">
      <DropLine position={dropPosition} />
      <Tooltip content={label} side={tooltipSide}>
        <Pressable
          {...data}
          selected={selected}
          data-drop-target={dropPosition === "inside" ? "" : undefined}
          draggable={draggable}
          aria-label={name}
          aria-current={selected ? "page" : undefined}
          onClick={onSelect}
          onContextMenu={onContextMenu}
          onDragStart={onDragStart}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          onDragEnd={onDragEnd}
          className={cn(
            "group/rail relative grid shrink-0 place-items-center rounded-[28%]",
            compact ? "size-9" : "size-10",
            "text-cream-muted hover:text-cream-bright focus-visible:text-cream-bright data-[selected]:text-cream-bright",
            railOutlineClass,
          )}
        >
          <span className="relative grid size-full place-items-center rounded-[inherit]">
            <span
              className={cn(
                "grid size-full place-items-center rounded-[inherit]",
                dimWhenIdle && [
                  "opacity-75 transition-opacity",
                  "group-hover/rail:opacity-100 group-focus-visible/rail:opacity-100 group-data-[selected]/rail:opacity-100",
                ],
                "[&>[data-shape]]:size-full [&>[data-shape]]:rounded-[inherit]",
                "[&>svg.lucide]:size-(--ui-icon) [&>svg.lucide]:[stroke-width:1.7]",
              )}
            >
              {children}
            </span>
            {mark ? <IndicatorDot {...mark} ring="chrome" /> : null}
          </span>
        </Pressable>
      </Tooltip>
    </div>
  );
}

/**
 * A collapsible folder of Spaces on a SpaceRail. Collapsed, it shows a 2×2 grid of miniature
 * Space avatars inside one rail tile; expanded, it opens downwards inside a tight Discord-style
 * vertical shell matching the rail tile width (`w-10`) with a folder icon on top and compact
 * `SpaceRailItem`s stacked below.
 */
export function SpaceRailGroup(props: {
  label: string;
  expanded: boolean;
  selected?: boolean;
  count?: number;
  state?: "waiting" | "working" | "results";
  tooltipSide?: "left" | "right";
  dropPosition?: SpaceRailDropPosition | null;
  draggable?: boolean;
  previews: ReactNode[];
  onToggle(): void;
  onContextMenu?: MouseEventHandler<HTMLButtonElement>;
  onDragStart?: DragEventHandler<HTMLElement>;
  onDragOver?: DragEventHandler<HTMLElement>;
  onDragLeave?: DragEventHandler<HTMLElement>;
  onDrop?: DragEventHandler<HTMLElement>;
  onDragEnd?: DragEventHandler<HTMLElement>;
  children: ReactNode;
}) {
  const {
    label,
    expanded,
    selected,
    count: waitingCount,
    state,
    tooltipSide = "right",
    dropPosition,
    draggable,
    previews,
    onToggle,
    onContextMenu,
    onDragStart,
    onDragOver,
    onDragLeave,
    onDrop,
    onDragEnd,
    children,
  } = props;
  const count = waitingCount ?? 0;
  const mark = !expanded ? (count > 0 ? { count } : state ? { state } : null) : null;
  const headerName = expanded
    ? `Collapse ${label}`
    : count > 0
      ? `${label}, ${countText(count)} unread`
      : label;

  return (
    <div className="relative flex shrink-0 items-center justify-center">
      <DropLine position={dropPosition} />
      <div
        data-slot="space-rail-group"
        data-selected={!expanded && selected ? "" : undefined}
        data-drop-target={dropPosition === "inside" ? "" : undefined}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={cn(
          "group/rail relative flex w-10 shrink-0 flex-col items-center bg-control-hover/60",
          "transition-[border-radius,padding,outline-color] duration-200 ease-out motion-reduce:transition-none",
          expanded ? "rounded-xl py-0.5" : "rounded-[28%] py-0",
          !expanded && railOutlineClass,
          expanded && "outline outline-1 outline-offset-2 outline-transparent",
          expanded && dropPosition === "inside" && "outline-cream-bright",
        )}
      >
        <Tooltip content={label} side={tooltipSide}>
          <Pressable
            selected={!expanded && selected}
            draggable={draggable}
            aria-label={headerName}
            aria-expanded={expanded}
            onClick={onToggle}
            onContextMenu={onContextMenu}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            className={cn(
              "relative grid shrink-0 place-items-center rounded-[28%] text-cream-muted",
              "transition-[width,height,color] duration-200 ease-out motion-reduce:transition-none",
              "hover:text-cream-bright focus-visible:text-cream-bright",
              expanded ? "size-9" : "size-10",
            )}
          >
            <span
              aria-hidden={expanded}
              className={cn(
                "absolute inset-0 grid grid-cols-2 grid-rows-2 gap-0.5 p-1 transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none",
                expanded
                  ? "pointer-events-none scale-75 opacity-0"
                  : "scale-100 opacity-75 group-hover/rail:opacity-100 group-focus-visible/rail:opacity-100 group-data-[selected]/rail:opacity-100",
              )}
            >
              {previews.slice(0, 4).map((preview, index) => (
                <span
                  key={index}
                  className="grid size-full place-items-center overflow-hidden rounded-[26%] [&>*]:size-full [&>*]:rounded-[inherit]"
                >
                  {preview}
                </span>
              ))}
            </span>
            <span
              aria-hidden={!expanded}
              className={cn(
                "absolute inset-0 grid place-items-center transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none",
                expanded ? "scale-100 opacity-100" : "pointer-events-none scale-75 opacity-0",
              )}
            >
              <Folder aria-hidden="true" className="size-(--ui-icon) fill-current stroke-none" />
            </span>
          </Pressable>
        </Tooltip>
        <div
          aria-hidden={!expanded}
          inert={!expanded ? true : undefined}
          className={cn(
            "grid w-full transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none",
            expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
          )}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="flex flex-col items-center gap-1.5 pt-1.5 pb-0.5">{children}</div>
          </div>
        </div>
        {mark ? <IndicatorDot {...mark} ring="chrome" /> : null}
      </div>
    </div>
  );
}
