import { TriangleAlert } from "lucide-react";
import * as React from "react";
import { cn } from "../class_names";
import { Pressable } from "../controls/Pressable";
import { OverflowFadeText } from "../layout/OverflowFadeText";
import { formatClock } from "./calendar_plan_model";
import type { DayString } from "./day_strings";

/** The color of a kind of calendar item, one of the tag colors. */
export type CalendarTone = "blue" | "green" | "purple" | "orange" | "yellow" | "red" | "gray";

const toneClass: Record<CalendarTone, string> = {
  blue: "[--event-tone:var(--tone-tag-blue)]",
  green: "[--event-tone:var(--tone-tag-green)]",
  purple: "[--event-tone:var(--tone-tag-purple)]",
  orange: "[--event-tone:var(--tone-tag-orange)]",
  yellow: "[--event-tone:var(--tone-tag-yellow)]",
  red: "[--event-tone:var(--tone-tag-red)]",
  gray: "[--event-tone:var(--tone-tag-gray)]",
};

/** Today's number and the time it is now: the one filled red mark on a calendar. */
export const calendarNowFill =
  "bg-[color-mix(in_srgb,var(--color-tone-red)_88%,black)] text-art-white";

/** An item's title and its quieter line, in its own color; a selected item's are cut from its fill. */
export const calendarTitleClass = "text-(--event-title) font-medium";
export const calendarDetailClass = "text-(--event-detail) tabular-nums";

const looks = {
  rest: [
    "[--event-title:color-mix(in_srgb,var(--event-tone)_30%,var(--misty-theme-text-bright))]",
    "[--event-detail:color-mix(in_srgb,var(--event-tone)_72%,var(--misty-theme-text))]",
  ],
  past: [
    "[--event-title:color-mix(in_srgb,var(--event-tone)_36%,var(--misty-theme-text-muted))]",
    "[--event-detail:color-mix(in_srgb,var(--event-tone)_44%,var(--misty-theme-text-muted))]",
  ],
  selected: [
    "[--event-title:var(--misty-theme-bg)]",
    "[--event-detail:color-mix(in_srgb,var(--misty-theme-bg)_82%,var(--event-tone))]",
    "bg-(--event-tone)",
  ],
};

const fills = {
  rest: "bg-[color-mix(in_srgb,var(--event-tone)_24%,var(--misty-theme-bg))] hover:bg-[color-mix(in_srgb,var(--event-tone)_31%,var(--misty-theme-bg))]",
  past: "bg-[color-mix(in_srgb,var(--event-tone)_13%,var(--misty-theme-bg))] hover:bg-[color-mix(in_srgb,var(--event-tone)_20%,var(--misty-theme-bg))]",
  none: "hover:bg-row-hover",
};

export interface CalendarBlockProps extends React.HTMLAttributes<HTMLDivElement> {
  tone: CalendarTone;
  /** Open beside the calendar: filled with its whole color. */
  selected?: boolean;
  /** Over already, so it sits back. */
  past?: boolean;
  /** Leaves the tint out, for a timed item on one line of a month. */
  plain?: boolean;
  /** Runs in from the day before, or on to the day after: that end is cut square, with no bar. */
  from?: "before";
  to?: "after";
}

/**
 * One item on a calendar: a soft tint of its color with a solid bar at its start, dimmed once it
 * is over and filled with the whole color while it is open. Its content is its own (a title in
 * `calendarTitleClass`, a time in `calendarDetailClass`). `CalendarWeekGrid` and
 * `CalendarMonthGrid` draw every item with it, so a kind has the same color in each view.
 */
export function CalendarBlock({
  tone,
  selected = false,
  past = false,
  plain = false,
  from,
  to,
  className,
  children,
  ...props
}: CalendarBlockProps) {
  return (
    <div
      {...props}
      data-selected={selected || undefined}
      data-past={past || undefined}
      className={cn(
        "relative flex min-w-0 overflow-hidden text-micro transition-colors",
        toneClass[tone],
        looks[selected ? "selected" : past ? "past" : "rest"],
        !selected && fills[plain ? "none" : past ? "past" : "rest"],
        from ? "rounded-l-none" : "rounded-l-sm",
        to ? "rounded-r-none" : "rounded-r-sm",
        className,
      )}
    >
      {from ? null : (
        <span
          aria-hidden="true"
          className={cn(
            "w-0.75 shrink-0 bg-(--event-tone)",
            plain && "my-0.75 rounded-full",
            past && !selected && "opacity-60",
          )}
        />
      )}
      {children}
    </div>
  );
}

/** An item on one line: a bar over the hours, or a row of a month's day. */
export interface CalendarLine {
  id: string;
  title: string;
  tone: CalendarTone;
  day: DayString;
  lastDay: DayString;
  /** Its start, for an item with a time. It has no tint in a month. */
  startMinute?: number;
  /** A time already written out, such as when something is due. */
  timeLabel?: string;
  done?: boolean;
  past?: boolean;
  /** There isn't enough free time left for it. */
  shortfall?: boolean;
  href?: string;
  onOpen?: () => void;
  /** The one being dragged, where it would land: it stands out and goes first. */
  lifted?: boolean;
  /** Left behind, faded, while it is dragged. */
  held?: boolean;
}

/** What a dragged item looks like where it would land, and what stays where it was. */
export const calendarLiftedClass = "shadow-md ring-1 ring-(--event-tone)";
export const calendarHeldClass = "opacity-40";

export function CalendarLineBlock({
  line,
  selected,
  from,
  to,
}: {
  line: CalendarLine;
  selected: boolean;
  from?: "before";
  to?: "after";
}) {
  const time = line.timeLabel ?? (line.startMinute === undefined ? "" : formatClock(line.startMinute));
  const body = (
    <span className="flex h-full min-w-0 items-center gap-1 px-1.5">
      {line.startMinute !== undefined ? (
        <span className={cn("shrink-0", calendarDetailClass)}>{time}</span>
      ) : null}
      <OverflowFadeText
        full
        className={cn("min-w-0 flex-1", calendarTitleClass, line.done && "line-through")}
      >
        {line.title}
      </OverflowFadeText>
      {line.shortfall && !line.done ? (
        <span className="flex shrink-0 items-center">
          <TriangleAlert
            aria-hidden="true"
            className={cn("size-(--ui-icon-detail)", !selected && "text-state-waiting")}
          />
          <span className="sr-only">Shortfall</span>
        </span>
      ) : null}
      {line.startMinute === undefined && time ? (
        <span className={cn("shrink-0 @max-[8rem]/line:hidden", calendarDetailClass)}>{time}</span>
      ) : null}
    </span>
  );
  const hit = "block h-full min-w-0 flex-1 text-left";
  return (
    <CalendarBlock
      tone={line.tone}
      selected={selected}
      past={line.past || line.done}
      plain={line.startMinute !== undefined}
      from={from}
      to={to}
      data-calendar-item={line.id}
      className={cn(
        "@container/line h-5",
        line.lifted && calendarLiftedClass,
        line.held && calendarHeldClass,
      )}
    >
      {line.onOpen ? (
        <Pressable onClick={line.onOpen} className={hit}>
          {body}
        </Pressable>
      ) : line.href ? (
        <a href={line.href} className={cn(hit, "outline-none")}>
          {body}
        </a>
      ) : (
        <span className={hit}>{body}</span>
      )}
    </CalendarBlock>
  );
}

export interface PlacedCalendarLine {
  line: CalendarLine;
  /** Its first and last column among the days shown. */
  start: number;
  end: number;
  row: number;
  from?: "before";
  to?: "after";
}

/** The end of an item that is pulled to make it longer or shorter, over its edge. */
export function CalendarEdge({
  edge,
  axis,
  onPress,
  onOpen,
}: {
  edge: "start" | "end";
  axis: "rows" | "columns";
  onPress: (event: React.PointerEvent<HTMLElement>, edge: "start" | "end") => void;
  /** A press that doesn't pull opens the item, as the rest of it does. */
  onOpen?: () => void;
}) {
  return (
    <span
      aria-hidden="true"
      data-calendar-edge={edge}
      onPointerDown={(event) => onPress(event, edge)}
      onClick={onOpen}
      className={cn(
        "pointer-events-auto absolute z-[1]",
        axis === "rows" ? "inset-x-0 h-1.5 cursor-ns-resize" : "inset-y-0 w-1.5 cursor-ew-resize",
        axis === "rows" ? (edge === "start" ? "top-0" : "bottom-0") : edge === "start" ? "left-0" : "right-0",
      )}
    />
  );
}

/** Sets lines under one another over a run of days: the longest first, each in the first free row. */
export function placeCalendarLines(
  lines: readonly CalendarLine[],
  days: readonly DayString[],
): PlacedCalendarLine[] {
  const placed: PlacedCalendarLine[] = [];
  const taken: boolean[][] = [];
  for (const line of lines) {
    const start = days.findIndex((day) => day >= line.day && day <= line.lastDay);
    if (start < 0) continue;
    let end = start;
    while (end + 1 < days.length && days[end + 1]! <= line.lastDay) end += 1;
    placed.push({
      line,
      start,
      end,
      row: 0,
      from: line.day < days[start]! ? "before" : undefined,
      to: line.lastDay > days[end]! ? "after" : undefined,
    });
  }
  placed.sort(
    (a, b) =>
      Number(b.line.lifted ?? false) - Number(a.line.lifted ?? false) ||
      a.start - b.start ||
      b.end - a.end ||
      (a.line.startMinute ?? -1) - (b.line.startMinute ?? -1) ||
      a.line.title.localeCompare(b.line.title),
  );
  for (const item of placed) {
    let row = 0;
    const free = (at: number) => {
      const cells = (taken[at] ??= []);
      for (let day = item.start; day <= item.end; day += 1) if (cells[day]) return false;
      return true;
    };
    while (!free(row)) row += 1;
    for (let day = item.start; day <= item.end; day += 1) taken[row]![day] = true;
    item.row = row;
  }
  return placed;
}
