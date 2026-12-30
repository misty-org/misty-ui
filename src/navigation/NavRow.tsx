import {
  Children,
  isValidElement,
  type ComponentPropsWithoutRef,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
} from "react";

import { cn } from "../class_names";
import { useTouch } from "../lib/FormFactor";
import { RowItem } from "../display/RowItem";
import { rowShape, rowShapeTwoLine } from "../display/row_shape";
import { Pressable } from "../controls/Pressable";
import {
  OverflowFadeText,
  type OverflowFadeTextProps,
} from "../layout/OverflowFadeText";
import { FoldChevron } from "../overlays/MenuChevron";
import "./nav_branch.css";

/**
 * How a sidebar row answers the pointer:
 * - `wash`: Pressable's row wash, which brightens all of its text too (the sidebar's places). The
 *   open row's text is brighter as well.
 * - `fill`: only the row's fill, leaving its marks and times quiet; its `NavRowLabel` brightens on
 *   its own (a list of chats).
 */
export type NavRowHover = "wash" | "fill";

/**
 * Whose text the row wears: the window chrome's (the sidebar), or a page's own (the menu of a
 * Settings or Agents window, a rail beside a catalog). The shape is the same either way.
 */
export type NavRowTone = "chrome" | "page";

export type NavRowProps = Omit<ComponentPropsWithoutRef<"button">, "ref"> & {
  /** The open page's row: the active fill, and `aria-current="page"`. */
  current?: boolean;
  /** Picked among several, or being renamed in place: the open row's fill without being it. */
  selected?: boolean;
  hover?: NavRowHover;
  tone?: NavRowTone;
  /**
   * Not pressed as a whole: a placeholder while the list loads, or the row while it holds a field.
   * It is a `div` that stands still under the pointer.
   */
  still?: boolean;
  /**
   * A part of the row above it that opens a page of its own, such as a thread under its folder or
   * agent, inside a NavBranch: indented under the parent row, on the branch's curve. Never a row of
   * chips.
   * `"face"` is for a row under one that leads with a face rather than a glyph (a thread under its
   * agent in the sidebar), so its label lines up past the wider face instead of sitting under it.
   */
  nested?: boolean | "face";
  /**
   * A two-line row whose label has more under it, such as a name over a Meter (Kura's
   * Devices). The caller stacks the lines beside the mark.
   */
  tall?: boolean;
  /**
   * A person or agent leads this row. Faces align with neighboring navigation glyphs.
   */
  face?: boolean;
  /**
   * A list row's height for glyph-only pages, including Settings and Preferences.
   * Never with `face` or `tall`.
   */
  compact?: boolean;
  /**
   * Its notifications are off (a muted channel or conversation): the row dims, as Discord greys a
   * muted channel, and comes back to full strength under the pointer and while open. A muted row
   * shows no unread count.
   */
  muted?: boolean;
  ref?: Ref<HTMLButtonElement>;
};

const chromeText = "text-[var(--workspace-tab-text)]";
const chromeMuted = "text-[var(--workspace-tab-muted)]";
const toneText: Record<NavRowTone, { bright: string; quiet: string }> = {
  chrome: { bright: chromeText, quiet: chromeMuted },
  page: { bright: "text-cream-bright", quiet: "text-cream" },
};

/**
 * One row of a navigation list: the window's sidebar, a Settings or Agents window's menu, a rail of
 * engines. Rows with glyphs, faces and nested items share the same height.
 * Each has a mark, its label, and what sits at its end, in quiet text (the chrome's,
 * or with `tone="page"` the page's). The open row takes the active fill.
 *
 * ```tsx
 * <NavRow current={here} onClick={open}><Icon />…<OverflowFadeText>{label}</OverflowFadeText></NavRow>
 * <NavRow hover="fill" selected={picked}>…<NavRowLabel bright={unread}>{title}</NavRowLabel></NavRow>
 * ```
 */
export function NavRow({
  current,
  selected,
  hover = "wash",
  tone = "chrome",
  still,
  nested,
  tall,
  face,
  compact,
  muted,
  className,
  ref,
  ...props
}: NavRowProps) {
  const filled = current || selected;
  const touchRow = useTouch() ? "" : undefined;
  const classes = cn(
    "group/nav-row flex-none",
    nested === "face" ? "ms-7 w-auto" : nested ? "ms-6.5 w-auto" : "w-full",
    tall ? rowShapeTwoLine : rowShape,
    "text-left text-control",
    hover === "wash" && current ? toneText[tone].bright : toneText[tone].quiet,
    filled && "bg-row-active",
    muted &&
      !filled &&
      "opacity-55 hover:opacity-100 focus-visible:opacity-100",
    !still &&
      !filled &&
      hover === "fill" &&
      "hover:bg-row-hover focus-visible:bg-row-hover",
    className,
  );
  if (still) {
    const { type: _type, ...rest } = props;
    return (
      <RowItem
        slotName="nav-row"
        multiline={Boolean(tall)}
        group={false}
        touchRow={Boolean(touchRow !== undefined)}
        {...(rest as HTMLAttributes<HTMLDivElement>)}
        aria-current={current ? "page" : undefined}
        className={classes}
      />
    );
  }
  return (
    <Pressable
      ref={ref}
      type="button"
      wash={hover === "wash" ? "row" : undefined}
      press="row"
      selected={selected}
      aria-current={current ? "page" : undefined}
      data-row-item=""
      data-nav-row=""
      data-nav-nested={nested || undefined}
      data-face={face || undefined}
      data-row-fill={hover === "fill" || undefined}
      data-touch-row={touchRow}
      {...props}
      className={classes}
    />
  );
}

/**
 * A `fill` row's title. It takes the chrome's own text under the pointer, and `bright` keeps it
 * there (the open, picked or unread row's title). A title that doesn't fit fades at its end, and
 * glides to its end and back while its row is under the pointer.
 */
export function NavRowLabel({
  bright,
  className,
  ...props
}: OverflowFadeTextProps & { bright?: boolean }) {
  return (
    <OverflowFadeText
      scroll
      {...props}
      className={cn(
        "-translate-y-[1px] text-control",
        bright
          ? chromeText
          : "group-hover/nav-row:text-[var(--workspace-tab-text)]",
        className,
      )}
    />
  );
}

/**
 * The rows of one navigation list, with the same 2.25px between them everywhere: close enough that
 * the list reads as one column, and still apart, so a hovered row's wash never runs into the open
 * one's.
 */
export function NavList({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement> & { ref?: Ref<HTMLDivElement> }) {
  return (
    <div
      data-slot="nav-list"
      {...props}
      className={cn("grid grid-cols-[minmax(0,1fr)] gap-0.5", className)}
    />
  );
}

/**
 * Rows that belong to the row above them, on a subtle line that comes down from the parent's leading
 * mark and curves into each row. Every row is a direct child, so each gets its own curve. Put it right after the parent row, and give each child `NavRow`
 * `nested` (or `nested="face"`), or indent full-width rows by `depth + 1`. Each row opens a page
 * of its own; a section of the open page is never one, since the page scrolls. The rows keep
 * NavList's 2.25px between them, and the branch keeps the same 2.25px from its parent row wherever
 * it is placed: as the parent's sibling in a NavList, or wrapped with it in an element of its own
 * (a row that drags with its branch).
 */
export function NavBranch({
  under = "glyph",
  depth = 0,
  className,
  style,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement> & {
  under?: "glyph" | "face";
  /** Nesting depth of the parent row (0 for top-level parents, 1 for children of top-level rows, etc.). */
  depth?: number;
}) {
  const rows = Children.toArray(children).filter(Boolean);
  if (!rows.length) return null;
  const branchStyle =
    depth > 0
      ? ({ ...style, "--nav-branch-depth": depth } as HTMLAttributes<HTMLDivElement>["style"])
      : style;
  return (
    <div
      role="group"
      data-slot="nav-branch"
      data-under={under}
      style={branchStyle}
      {...props}
      className={className}
    >
      {rows.map((row, index) => (
        <div
          key={isValidElement(row) && row.key != null ? row.key : index}
          data-slot="nav-branch-item"
        >
          <span aria-hidden="true" data-slot="nav-branch-line" />
          {row}
        </div>
      ))}
    </div>
  );
}

/**
 * The arrow that folds away what is under a sidebar row, when pressing the row itself does something
 * else (opens it). It stands right after the row's name, never at the row's far end, which is kept for
 * the row's own tools. The name's button takes only the room it needs, this comes next, and
 * NavRowEnd pushes the rest to the end.
 *
 * ```tsx
 * <RowItem hover="row" tone="chrome" className="group/nav-row">
 *   <Pressable className="flex min-w-0 …">…<NavRowLabel>{name}</NavRowLabel></Pressable>
 *   <NavRowFold name={name} open={open} onToggle={toggle} />
 *   <NavRowEnd>{status}</NavRowEnd>
 * </RowItem>
 * ```
 */
export function NavRowFold({
  name,
  open,
  onToggle,
}: {
  /** What it folds, for its label: "Collapse misty-org". */
  name: string;
  open: boolean;
  onToggle(): void;
}) {
  return (
    <Pressable
      type="button"
      wash="text"
      data-slot="nav-row-fold"
      aria-label={`${open ? "Collapse" : "Expand"} ${name}`}
      aria-expanded={open}
      onClick={onToggle}
      className="relative -ms-1.5 flex size-6 shrink-0 items-center justify-center rounded"
    >
      <FoldChevron open={open} className="translate-y-[1px]" />
    </Pressable>
  );
}

/**
 * What a sidebar row says at its far end (a branch, a status, a count), past its name and fold arrow.
 * It takes the room left over, so keep it in the row even when it has nothing to say.
 */
export function NavRowEnd({ children }: { children?: ReactNode }) {
  return (
    <span
      data-slot="nav-row-end"
      className="flex shrink-0 grow items-center justify-end gap-(--ui-row-gap) empty:-ms-(--ui-row-gap) [&>[data-text-overflowing]]:-translate-y-[1px]"
    >
      {children}
    </span>
  );
}

export function NavRowCount({ count }: { count: number }) {
  return (
    <span
      data-slot="nav-row-count"
      className={cn(
        "shrink-0 text-caption tabular-nums",
        count ? "opacity-70" : "opacity-50",
      )}
    >
      {count}
    </span>
  );
}

export interface NavGroupHeadingProps extends HTMLAttributes<HTMLDivElement> {
  /** The group's name. Without it the heading holds its `children` alone (a placeholder). */
  name?: ReactNode;
  /** Optional count rendered directly beside the heading label. */
  count?: number;
  /** A group that folds away: its name is a button, with a chevron right after it. */
  collapsible?: { open: boolean; onToggle(): void };
  tone?: NavRowTone;
  ref?: Ref<HTMLDivElement>;
}

/**
 * The heading over a group of sidebar rows (Text Channels, Agents), its name in title
 * case: 31.5px, the caption role at medium weight, in the chrome's quiet text, brightening under the
 * pointer.
 */
export function NavGroupHeading({
  name,
  count,
  collapsible,
  tone = "chrome",
  className,
  children,
  ref,
  ...props
}: NavGroupHeadingProps) {
  const nameClass =
    "flex min-w-0 items-center gap-1.5 rounded-md text-meta font-medium";
  const label = (
    <>
      <span className="truncate">{name}</span>
      {count !== undefined && <NavRowCount count={count} />}
    </>
  );
  return (
    <div
      ref={ref}
      data-slot="nav-group-heading"
      {...props}
      className={cn(
        "flex h-(--ui-heading-height) items-center justify-between gap-1 pl-(--ui-icon-inset) opacity-80",
        tone === "chrome" ? chromeMuted : "text-cream-muted",
        className,
      )}
    >
      {collapsible ? (
        <Pressable
          type="button"
          className={cn(nameClass, "h-full flex-1")}
          aria-label={typeof name === "string" ? name : undefined}
          aria-description={count !== undefined ? String(count) : undefined}
          aria-expanded={collapsible.open}
          onClick={collapsible.onToggle}
        >
          {label}
          <FoldChevron open={collapsible.open} />
        </Pressable>
      ) : (
        <span className={nameClass}>{label}</span>
      )}
      {children}
    </div>
  );
}
