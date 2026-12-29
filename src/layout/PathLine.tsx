import { ChevronRight } from "lucide-react";
import * as React from "react";
import { cn } from "../class_names";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "../overlays/DropdownMenu";
import { SearchablePicker, type SearchablePickerProps } from "../overlays/SearchablePicker";
import { renderIcon, type IconSource } from "./ActionBar";
import { OverflowFadeText } from "./OverflowFadeText";

export type PathLineSegment = {
  /** Stable key; defaults to the segment's position. */
  id?: string;
  icon?: IconSource;
  label: string;
  /** Menu rows opened from the segment, e.g. a few choices to switch to. */
  menu?: React.ReactNode;
  /**
   * A searchable list opened from the segment instead of a menu, for a long list such as the
   * folders to switch to.
   */
  picker?: PathLinePicker;
  /**
   * Runs when the segment is pressed, for a path whose folders open: the segment is a quiet button
   * with no chevron of its own. Ignored when the segment has a `menu` or a `picker`.
   */
  onSelect?: () => void;
  /**
   * The segment drawn by its owner, for one that keeps a menu and its state together (the computer
   * a chat runs on). Its trigger is a `PathLineButton`. `label` still says what it reads.
   */
  control?: React.ReactNode;
};

/** A SearchablePicker opened from a path line segment, which is its trigger. */
export type PathLinePicker = Omit<
  SearchablePickerProps,
  "label" | "icon" | "placeholder" | "trigger" | "side" | "align" | "size" | "variant" | "className"
> & {
  /** The list's name, e.g. "Folder". Defaults to the segment's label. */
  label?: string;
};

export type PathLineProps = {
  segments: ReadonlyArray<PathLineSegment>;
  /** Accessible name, e.g. "Where this chat works". */
  label?: string;
  /** Layout only: margins or placement. */
  className?: string;
};

/** No label fades away entirely; past this the line clips at its edge. */
const minLabelPx = 24;

/**
 * The widest any label may be so that every label fits in `available`, cutting the longest first:
 * the longest shortens down to the next longest, then both shorten together, and so on. Returns
 * null when everything fits as it is.
 */
export function pathLineLabelCap(natural: ReadonlyArray<number>, available: number): number | null {
  const total = natural.reduce((sum, width) => sum + width, 0);
  if (total <= available) return null;
  const sorted = [...natural].sort((a, b) => a - b);
  let kept = 0;
  for (let index = 0; index < sorted.length; index += 1) {
    const cap = (available - kept) / (sorted.length - index);
    if (cap < sorted[index]) return Math.max(minLabelPx, Math.floor(cap));
    kept += sorted[index];
  }
  return null;
}

const segmentClass = cn(
  "flex min-w-0 shrink-0 items-center gap-1 rounded-md",
  "[&>svg.lucide:not([class*='size-'])]:size-(--ui-icon-compact)",
);

/** A segment that opens a menu or a picker. */
const openerClass = cn(
  segmentClass,
  "h-6 cursor-pointer px-1 outline-none hover:bg-control-hover hover:text-cream",
  "focus-visible:bg-control-hover focus-visible:text-cream",
  "data-[state=open]:bg-control-active data-[state=open]:text-cream",
);

/** An icon and a name that fades, no wider than its `PathLine` allows. */
function SegmentBody({ icon, label }: { icon?: IconSource; label: string }) {
  return (
    <>
      {renderIcon(icon, "size-(--ui-icon-compact) shrink-0")}
      <OverflowFadeText data-path-label="" full className="max-w-(--path-label-max,none)">
        {label}
      </OverflowFadeText>
    </>
  );
}

/** A segment of a `PathLine` that opens something: the trigger inside a segment's own `control`. */
export const PathLineButton = React.forwardRef<
  HTMLButtonElement,
  Omit<React.ComponentProps<"button">, "children" | "className"> & {
    icon?: IconSource;
    label: string;
  }
>(function PathLineButton({ icon, label, ...props }, ref) {
  return (
    <button ref={ref} type="button" className={openerClass} {...props}>
      <SegmentBody icon={icon} label={label} />
    </button>
  );
});

/**
 * Where something works, as one quiet line: "Space › folder" under the composer. Each segment
 * fades instead of wrapping, and the longest name shortens first. Segments with a menu or a picker
 * open it, like a list of folders to switch to; a segment with `onSelect` is a quiet button that
 * runs it, like a folder in a file's path. The line is sans; paths are never set in monospace here.
 * It is not a breadcrumb bar of buttons across a page's top: it stays one quiet line.
 */
export function PathLine({ segments, label, className }: PathLineProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const [cap, setCap] = React.useState<number | null>(null);
  const labelKey = segments.map((segment) => segment.label).join("\n");

  const measure = React.useCallback(() => {
    const root = rootRef.current;
    if (!root) return;
    const width = root.getBoundingClientRect().width;
    if (width === 0) return;
    const labels = Array.from(root.querySelectorAll<HTMLElement>("[data-path-label]"));
    const natural = labels.map((element) => element.scrollWidth);
    const shown = labels.reduce((sum, element) => sum + element.getBoundingClientRect().width, 0);
    const children = Array.from(root.children) as HTMLElement[];
    const used = children.reduce((sum, element) => sum + element.getBoundingClientRect().width, 0);
    const gap = Number.parseFloat(getComputedStyle(root).columnGap) || 0;
    const fixed = used - shown + Math.max(0, children.length - 1) * gap;
    const next = pathLineLabelCap(natural, width - fixed);
    setCap((value) => (value === next ? value : next));
  }, []);

  React.useLayoutEffect(() => {
    measure();
  }, [measure, labelKey]);

  React.useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(() => measure());
    observer.observe(root);
    return () => observer.disconnect();
  }, [measure]);

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label={label}
      data-slot="path-line"
      style={cap === null ? undefined : ({ "--path-label-max": `${cap}px` } as React.CSSProperties)}
      className={cn(
        "flex h-6 min-w-0 items-center gap-1 overflow-hidden font-sans text-meta text-cream-muted",
        className,
      )}
    >
      {segments.map((segment, index) => {
        const { icon, label: name } = segment;
        return (
          <React.Fragment key={segment.id ?? index}>
            {index > 0 ? (
              <ChevronRight aria-hidden="true" className="size-(--ui-icon-detail) shrink-0 text-cream-muted" />
            ) : null}
            {segment.control ? (
              segment.control
            ) : segment.picker ? (
              <SearchablePicker
                {...segment.picker}
                label={segment.picker.label ?? segment.label}
                side="top"
                align="start"
                trigger={<PathLineButton icon={icon} label={name} />}
              />
            ) : segment.menu ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <PathLineButton icon={icon} label={name} />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" side="top">
                  {segment.menu}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : segment.onSelect ? (
              <PathLineButton icon={icon} label={name} onClick={segment.onSelect} />
            ) : (
              <span className={segmentClass}>
                <SegmentBody icon={icon} label={name} />
              </span>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}
