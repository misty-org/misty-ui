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
import {
  rowShapeFace,
  rowShape,
  rowShapeNav,
  rowShapeTwoLine,
} from "../display/row_shape";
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
   * A part of the row above it that opens a page of its own, such as a thread under its agent, inside a NavBranch:
   * no mark of its own, its label lined up with the label of the row it belongs to. The row and
   * its fill start past the branch's lines, so the open row's fill never covers them. Never a row
   * of chips.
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
    nested === "face" ? "ms-6.5 w-auto" : nested ? "ms-6 w-auto" : "w-full",
    tall
      ? rowShapeTwoLine
      : face
        ? rowShapeFace
        : compact
          ? rowShape
          : rowShapeNav,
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
      <div
        data-slot="nav-row"
        data-touch-row={touchRow}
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
 * there (the open, picked or unread row's title).
 */
export function NavRowLabel({
  bright,
  className,
  ...props
}: OverflowFadeTextProps & { bright?: boolean }) {
  return (
    <OverflowFadeText
      {...props}
      className={cn(
        "text-control",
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
      className={cn("grid gap-0.5", className)}
    />
  );
}

/**
 * Rows that belong to the row above them, set in under it beside one straight hairline, as a docs
 * sidebar's pages sit under their section: the line runs down from under the parent's mark, past
 * every row, ending with the last one, with no elbows or branches. Put it right after the parent
 * row, and give each child `NavRow` `nested` (or `nested="face"`, matching `under`). `under="face"`
 * runs the line under a face (a thread under its agent) rather than a glyph. Each row opens a page of
 * its own; a section of the open page is never one, since the page scrolls. The rows keep NavList's
 * 2.25px between them, and the branch keeps the same 2.25px from its parent row wherever it is
 * placed: as the parent's sibling in a NavList, or wrapped with it in an element of its own (a row
 * that drags with its branch).
 */
export function NavBranch({
  under = "glyph",
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement> & { under?: "glyph" | "face" }) {
  const rows = Children.toArray(children).filter(Boolean);
  if (!rows.length) return null;
  return (
    <div
      role="group"
      data-slot="nav-branch"
      data-under={under}
      {...props}
      className={className}
    >
      {rows.map((row, index) => (
        <div
          key={isValidElement(row) && row.key != null ? row.key : index}
          data-slot="nav-branch-item"
        >
          {row}
        </div>
      ))}
    </div>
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
  /** A group that folds away: its name is a button, with a chevron. */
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
        "flex h-8 items-center justify-between gap-1 pl-(--ui-icon-inset) opacity-80",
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
          <FoldChevron className="ml-auto" open={collapsible.open} />
        </Pressable>
      ) : (
        <span className={nameClass}>{label}</span>
      )}
      {children}
    </div>
  );
}
