import { ArrowRightLeft, ChevronDown, ChevronLeft, ChevronRight, FileText, TriangleAlert } from "lucide-react";
import * as React from "react";
import { cn } from "../classNames";
import { Button } from "../controls/Button";
import { Checkbox } from "../controls/Checkbox";
import { IconButton } from "../controls/IconButton";
import { InlineLink } from "../controls/InlineLink";
import { Pressable } from "../controls/Pressable";
import { AgentFace } from "../display/AgentFace";
import { Badge } from "../display/Badge";
import { Surface } from "../display/Surface";
import { Text } from "../display/Text";
import { BotIcon } from "../icons/BotIcon";
import { useNow } from "../hooks/useNow";
import { OverflowFadeText } from "../layout/OverflowFadeText";
import {
  CalendarBlock,
  CalendarEdge,
  CalendarLineBlock,
  calendarDetailClass,
  calendarHeldClass,
  calendarLiftedClass,
  calendarNowFill,
  calendarTitleClass,
  placeCalendarLines,
  type CalendarLine,
  type CalendarTone,
} from "./CalendarBlock";
import {
  dayUnder,
  drawnRange,
  isTimed,
  movedTo,
  rangeOn,
  resizedTo,
  useCalendarGesture,
  type CalendarChange,
  type CalendarLanding,
  type CalendarPoint,
  type CalendarRange,
} from "./calendarDrag";
import { addDays, dayDate, dayString, type DayString } from "@misty-ui/shared/patterns/dayStrings";
import {
  daysFrom,
  formatClock,
  formatClockRange,
  formatHourLabel,
  formatMinuteRange,
  formatShortDuration,
  isHourUsable,
  setClockFormat,
  shortfallDueItems,
  weekDaysFrom,
  type CalendarAllDayEvent,
  type CalendarAttachedPage,
  type CalendarDueItem,
  type CalendarMutedEvent,
  type CalendarWorkSession,
  type ClockFormat,
  type UsableHoursRange,
  type UsableHoursWindow,
} from "@misty-ui/shared/patterns/calendarPlanModel";

export type { CalendarChange, CalendarRange };
export {
  useCalendarGesture,
  setClockFormat,
  type ClockFormat,
  daysFrom,
  formatClock,
  formatClockRange,
  formatHourLabel,
  formatMinuteRange,
  formatShortDuration,
  isHourUsable,
  shortfallDueItems,
  weekDaysFrom,
  type CalendarAllDayEvent,
  type CalendarAttachedPage,
  type CalendarDueItem,
  type CalendarMutedEvent,
  type CalendarWorkSession,
  type UsableHoursRange,
  type UsableHoursWindow,
};

/** The color each kind of item has, in a week and in a month alike. */
export const calendarTones = {
  event: "blue",
  session: "green",
  bot: "purple",
  due: "orange",
} as const satisfies Record<string, CalendarTone>;

/** What something from outside the calendar would take while it is dragged over it. */
export interface CalendarPlacing {
  title: string;
  tone: CalendarTone;
  at: CalendarRange;
}

/** How tall an hour is drawn, with its height in pixels to fit text by. */
const hourSizes = {
  small: { height: "h-8", pixels: 32 },
  normal: { height: "h-11", pixels: 44 },
  large: { height: "h-16", pixels: 64 },
  huge: { height: "h-24", pixels: 96 },
} as const;

export type CalendarHourSize = keyof typeof hourSizes;

/** From the smallest hour to the tallest. */
export const calendarHourSizes = Object.keys(hourSizes) as CalendarHourSize[];

export interface CalendarWeekGridProps {
  /** The first day shown: a week's first day, or the one day of a day view. */
  weekStart: DayString;
  /** How many days are shown from `weekStart` on, 1 to 14. Defaults to a week. */
  days?: number;
  /** Leaves Saturdays and Sundays out when false. */
  weekends?: boolean;
  /**
   * Draws the grid's own title and its previous, Today and next controls, and is called with the
   * week they move to. Leave it out when the page around the grid has those in its own bar.
   */
  onWeekChange?: (nextWeekStart: DayString) => void;
  /** Assignments and tasks due during or near the week; shown in the all-day strip and shortfall callout. */
  dueItems: readonly CalendarDueItem[];
  /** The owner's timed events. */
  events?: readonly CalendarMutedEvent[];
  /** Events that take whole days, as bars over the hours. */
  allDayEvents?: readonly CalendarAllDayEvent[];
  /** Checkable Bot and owner work sessions scheduled across the week. */
  sessions: readonly CalendarWorkSession[];
  /** Hours of the day where work may be scheduled. */
  usableHours?: UsableHoursWindow;
  /** Softly shades the hours outside `usableHours`. */
  shadeHours?: boolean;
  /** The "What won't fit" callout over the days. Turn it off where the page lists it elsewhere. */
  showShortfalls?: boolean;
  /** First visible hour on the grid (0 to 23). Defaults to 7. */
  startHour?: number;
  /** Last visible hour on the grid (1 to 24). Defaults to 22. */
  endHour?: number;
  /** Override for the current day highlight; defaults to today. */
  today?: DayString;
  /**
   * The calendar's time zone, as an IANA name. Its short name heads the hour column ("PST") and the
   * line marking now is read in it. Defaults to the computer's own.
   */
  timeZone?: string;
  /** More time zones, each with its own column of hours before the calendar's. */
  zones?: readonly string[];
  /** How tall an hour is. */
  hourSize?: CalendarHourSize;
  /** Folds what takes whole days to two rows, with the rest of each day counted. */
  allDayFolded?: boolean;
  /** Called when the whole days are folded or opened. Without it they can't be. */
  onAllDayFolded?: (folded: boolean) => void;
  /** The item open beside the grid, by its id. It is filled with its whole color. */
  selectedId?: string;
  /** Items picked together, each filled as the open one is. */
  pickedIds?: readonly string[];
  /** Something dragged over the calendar from outside it, drawn where it would land. */
  placing?: CalendarPlacing | null;
  /** Called when a due item is opened. */
  onOpenDueItem?: (item: CalendarDueItem) => void;
  /** Called when a timed event is opened. */
  onOpenEvent?: (event: CalendarMutedEvent) => void;
  /** Called when an all-day event is opened. */
  onOpenAllDayEvent?: (event: CalendarAllDayEvent) => void;
  /** Called when a work session card is clicked. */
  onSelectSession?: (session: CalendarWorkSession) => void;
  /** Called when a work session checkbox is toggled. */
  onToggleSessionComplete?: (sessionId: string, completed: boolean) => void;
  /** Called when the Move control on a work session is clicked. */
  onMoveSession?: (session: CalendarWorkSession) => void;
  /** Called when an attached Space page pill on a work session is clicked. */
  onOpenAttachedPage?: (page: CalendarAttachedPage, session: CalendarWorkSession) => void;
  /**
   * Called with the hours, or the whole days, drawn across the empty calendar, and with the half
   * hour or the day that is double-clicked.
   */
  onAdd?: (range: CalendarRange) => void;
  /** Called when the empty calendar is clicked once. */
  onPressEmpty?: () => void;
  /** Lets items be dragged to another time or day, and longer or shorter by their edges. */
  onReschedule?: (change: CalendarChange) => void;
  /** Called when a drag takes hold of an item, before anything moves. */
  onHold?: (id: string) => void;
  /** Called when a dragged item is held at the side, to go to the days before or after. */
  onTurn?: (direction: -1 | 1) => void;
  /** Called when a day's name is pressed, to show that day alone. */
  onOpenDay?: (day: DayString) => void;
  /** Accessible name for the weekly calendar view. */
  label?: string;
  className?: string;
}

const rangeStartFormat = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });
const rangeEndFormat = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric",
});
const weekdayFormat = new Intl.DateTimeFormat(undefined, { weekday: "short" });
const fullDayFormat = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  month: "short",
  day: "numeric",
});

function formatWeekTitle(days: readonly DayString[]): string {
  const first = dayDate(days[0]);
  const last = dayDate(days[days.length - 1]);
  return `${rangeStartFormat.format(first)} – ${rangeEndFormat.format(last)}`;
}

/** The day and the minute of the day it is in a time zone. */
export function zoneNow(at: number, timeZone: string | undefined): { day: DayString; minute: number } {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(at));
    const read = (type: Intl.DateTimeFormatPartTypes) =>
      parts.find((part) => part.type === type)?.value ?? "";
    return {
      day: `${read("year")}-${read("month")}-${read("day")}`,
      minute: Number(read("hour")) * 60 + Number(read("minute")),
    };
  } catch {
    const date = new Date(at);
    return { day: dayString(date), minute: date.getHours() * 60 + date.getMinutes() };
  }
}

/** A time zone's short name, such as "PST", or its offset where it has none. */
function zoneLabel(at: number, timeZone: string | undefined): string {
  try {
    return (
      new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "short" })
        .formatToParts(new Date(at))
        .find((part) => part.type === "timeZoneName")?.value ?? ""
    );
  } catch {
    return "";
  }
}

/** How many minutes a time zone is ahead of another at a moment. */
function minutesAhead(at: number, zone: string, of: string | undefined): number {
  const there = zoneNow(at, zone);
  const here = zoneNow(at, of);
  const days = Math.round((dayDate(there.day).getTime() - dayDate(here.day).getTime()) / 86_400_000);
  return days * 24 * 60 + there.minute - here.minute;
}

/** How many rows of whole days are left once they are folded. */
const FOLDED_ROWS = 2;

function clampPosition(
  startMinute: number,
  endMinute: number,
  gridStartMinute: number,
  gridEndMinute: number,
): { topPercent: number; heightPercent: number } | null {
  const clippedStart = Math.max(startMinute, gridStartMinute);
  const clippedEnd = Math.min(endMinute, gridEndMinute);
  if (clippedEnd <= clippedStart) return null;
  const span = gridEndMinute - gridStartMinute;
  return {
    topPercent: ((clippedStart - gridStartMinute) / span) * 100,
    heightPercent: Math.max(((clippedEnd - clippedStart) / span) * 100, (24 / span) * 100),
  };
}

type TimedEntry =
  | { kind: "event"; id: string; startMinute: number; endMinute: number; event: CalendarMutedEvent }
  | {
      kind: "session";
      id: string;
      startMinute: number;
      endMinute: number;
      session: CalendarWorkSession;
    };

/**
 * Sets what overlaps side by side, as calendars do: each entry gets the first column free at its
 * start, and every entry of one run of overlaps shares the run's number of columns.
 */
function sideBySide(entries: readonly TimedEntry[]) {
  const sorted = [...entries].sort(
    (a, b) => a.startMinute - b.startMinute || b.endMinute - a.endMinute,
  );
  const placed: { entry: TimedEntry; column: number; columns: number }[] = [];
  let run: typeof placed = [];
  let ends: number[] = [];
  let runEnd = -1;
  const close = () => {
    for (const place of run) place.columns = ends.length;
    run = [];
    ends = [];
  };
  for (const entry of sorted) {
    if (run.length && entry.startMinute >= runEnd) close();
    let column = ends.findIndex((end) => end <= entry.startMinute);
    if (column < 0) column = ends.length;
    ends[column] = entry.endMinute;
    const place = { entry, column, columns: 1 };
    run.push(place);
    placed.push(place);
    runEnd = Math.max(runEnd, entry.endMinute);
  }
  close();
  return placed;
}

/** What is being dragged over the calendar, and where it would land. */
interface Held {
  /** Empty for new hours being drawn. */
  id: string;
  how: "move" | "resize" | "draw";
  title: string;
  tone: CalendarTone;
  landing: CalendarLanding;
}

/** How long an item is held at the side before the calendar turns, in milliseconds. */
const TURN_AFTER = 800;

/** What is this low or lower, in pixels, reads on one line. It is half an hour of the usual size. */
const LINE_PIXELS = 23;

/** How many lines of a title fit over its time, in a block this many pixels tall. */
function titleLines(pixels: number): number {
  return Math.max(1, Math.min(6, Math.floor((pixels - 6) / 16) - 1));
}

/**
 * A private calendar's days side by side, a week, a few days or one: each day's name with today's
 * number on red, a row for what takes the whole day or is due that day, then the hours down the
 * page under the calendar's time zone, with a red line across the days where now is. Each item is
 * a soft tint of its kind's color (`calendarTones`) with a solid bar at its start: events, and the
 * work sessions of the owner and Bots, which are checked off in place and carry the Bot's face, a
 * note that it was moved, its attached page and Move. What is over is dimmed, what is open beside
 * the grid is filled, and what overlaps sits side by side. `shadeHours` shades the hours no work
 * is planned in, and a "What won't fit" callout stands over the days when a due item lacks free
 * time. With `onReschedule` an item is dragged to another time, day or the all-day row and pulled
 * longer or shorter by its edges, and with `onAdd` new hours are drawn on the empty calendar. An
 * item can have a color of its own (`tone`), `zones` adds hour columns in other time zones,
 * `hourSize` makes the hours taller, and `allDayFolded` keeps a busy all-day row to two lines. The
 * grid is flush, with no frame of its own, so the page's bar above it carries the month
 * and the way to other weeks; pass `onWeekChange` only where nothing around it does. A whole month
 * is `CalendarMonthGrid`.
 *
 * ```tsx
 * <CalendarWeekGrid weekStart="2026-12-21" dueItems={due} events={events} sessions={sessions}
 *   onToggleSessionComplete={toggleComplete} onMoveSession={moveSession} />
 * ```
 */
export function CalendarWeekGrid({
  weekStart,
  days: dayCount = 7,
  weekends = true,
  onWeekChange,
  dueItems,
  events = [],
  allDayEvents = [],
  sessions,
  usableHours = { startHour: 8, endHour: 19 },
  shadeHours = false,
  showShortfalls = true,
  startHour = 7,
  endHour = 22,
  today: givenToday,
  timeZone,
  zones = [],
  hourSize = "normal",
  allDayFolded = false,
  onAllDayFolded,
  selectedId,
  pickedIds = [],
  placing,
  onOpenDueItem,
  onOpenEvent,
  onOpenAllDayEvent,
  onSelectSession,
  onToggleSessionComplete,
  onMoveSession,
  onOpenAttachedPage,
  onAdd,
  onPressEmpty,
  onReschedule,
  onHold,
  onTurn,
  onOpenDay,
  label = "Private calendar week",
  className,
}: CalendarWeekGridProps) {
  const shownCount = Math.max(1, Math.min(14, Math.floor(dayCount)));
  const days = React.useMemo(
    () => daysFrom(weekStart, shownCount, weekends || shownCount === 1),
    [weekStart, shownCount, weekends],
  );
  const clock = useNow();
  const current = zoneNow(clock, timeZone);
  const today = givenToday ?? current.day;
  const zone = zoneLabel(clock, timeZone);
  const shortfalls = React.useMemo(() => shortfallDueItems(dueItems), [dueItems]);

  const safeStart = Math.max(0, Math.min(22, Math.floor(startHour)));
  const safeEnd = Math.max(safeStart + 1, Math.min(24, Math.ceil(endHour)));
  const hours = React.useMemo(
    () => Array.from({ length: safeEnd - safeStart }, (_, index) => safeStart + index),
    [safeStart, safeEnd],
  );
  const gridStartMinute = safeStart * 60;
  const gridEndMinute = safeEnd * 60;
  const nowPercent =
    current.minute >= gridStartMinute && current.minute < gridEndMinute
      ? ((current.minute - gridStartMinute) / (gridEndMinute - gridStartMinute)) * 100
      : null;
  const nowShown = nowPercent !== null && days.includes(today);
  const isPast = (day: DayString, endMinute: number) =>
    day < today || (day === today && endMinute <= current.minute);

  // The hours open a little before now, or before the usable hours on a week without today.
  const scroller = React.useRef<HTMLDivElement>(null);
  const opensAt = days.includes(today)
    ? Math.min(current.minute / 60 - 3, usableHours.endHour - 4)
    : usableHours.startHour - 1;
  React.useLayoutEffect(() => {
    const element = scroller.current;
    const row = element?.querySelector<HTMLElement>("[data-usable]")?.offsetHeight ?? 0;
    if (element && row) element.scrollTop = Math.max(0, opensAt - safeStart) * row;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the grid first appears
  }, []);
  const { height: hourHeight, pixels: hourPixels } = hourSizes[hourSize];
  // The hours in the middle stay there when they get taller or shorter.
  const drawnPixels = React.useRef(hourPixels);
  React.useLayoutEffect(() => {
    const element = scroller.current;
    const from = drawnPixels.current;
    drawnPixels.current = hourPixels;
    if (!element || from === hourPixels) return;
    const header = element.firstElementChild?.clientHeight ?? 0;
    const middle = (element.clientHeight - header) / 2;
    element.scrollTop = Math.max(0, ((element.scrollTop + middle) * hourPixels) / from - middle);
  }, [hourPixels]);
  const pixelsOf = (minutes: number) => (minutes * hourPixels) / 60;
  const isShort = (minutes: number) => pixelsOf(minutes) <= LINE_PIXELS;
  const isSelected = (id: string) => id === selectedId || pickedIds.includes(id);

  const root = React.useRef<HTMLElement>(null);
  const [dragged, setHeld] = React.useState<Held | null>(null);
  const held: Held | null =
    dragged ??
    (placing
      ? { id: "", how: "draw", title: placing.title, tone: placing.tone, landing: { at: placing.at, change: null } }
      : null);
  const follow = useCalendarGesture();
  // A drag outlives the render it began in: the calendar can turn under it.
  const latest = React.useRef({ onAdd, onReschedule, onHold, onTurn });
  latest.current = { onAdd, onReschedule, onHold, onTurn };
  const movable = Boolean(onReschedule);

  const pointAt = (x: number, y: number): CalendarPoint | null => {
    const hourGrid = root.current?.querySelector('[data-slot="calendar-hour-grid"]');
    const strip = root.current?.querySelector('[data-slot="calendar-due-strip"]');
    if (!hourGrid || !strip) return null;
    const day = dayUnder(hourGrid, x);
    const box = hourGrid.getBoundingClientRect();
    if (!day || !box.height) return null;
    return {
      day,
      minute: gridStartMinute + ((y - box.top) / box.height) * (gridEndMinute - gridStartMinute),
      whole: y < strip.getBoundingClientRect().bottom,
    };
  };

  /** Scrolls the hours while the pointer is held at their top or bottom. */
  const glide = (y: number) => {
    const element = scroller.current;
    const strip = root.current?.querySelector('[data-slot="calendar-due-strip"]');
    if (!element || !strip) return;
    const top = strip.getBoundingClientRect().bottom;
    const { bottom } = element.getBoundingClientRect();
    if (y > bottom - 32) element.scrollTop += Math.min(12, Math.ceil((y - bottom + 32) / 4));
    else if (y > top && y < top + 24) element.scrollTop -= Math.ceil((top + 24 - y) / 4);
  };

  const hold = (next: Held) =>
    setHeld((current) =>
      current && JSON.stringify(current) === JSON.stringify(next) ? current : next,
    );

  /** Takes hold of an item by its middle, or by the edge it is pulled by. */
  const grab = (
    press: React.PointerEvent<HTMLElement>,
    item: { id: string; title: string; tone: CalendarTone; from: CalendarRange; wholeOnly?: boolean },
    edge?: "start" | "end",
  ) => {
    const start = pointAt(press.clientX, press.clientY);
    if (!start) return;
    const { id, title, tone, from, wholeOnly } = item;
    let landing: CalendarLanding | null = null;
    let side: -1 | 0 | 1 = 0;
    let sideSince = 0;
    follow(press, {
      cursor: !edge ? "move" : isTimed(from) ? "rows" : "columns",
      onDrag: (x, y) => {
        if (!landing) latest.current.onHold?.(id);
        if (isTimed(from) || !wholeOnly) glide(y);
        const box = root.current?.querySelector('[data-slot="calendar-hour-grid"]');
        const gutter = box?.querySelector("[data-calendar-column]");
        if (!edge && box && gutter) {
          const at =
            x < gutter.getBoundingClientRect().left
              ? -1
              : x > box.getBoundingClientRect().right - 8
                ? 1
                : 0;
          const now = performance.now();
          if (at !== side) {
            side = at;
            sideSince = now;
          } else if (at && now - sideSince > TURN_AFTER) {
            sideSince = now;
            latest.current.onTurn?.(at);
          }
        }
        const to = pointAt(x, y);
        if (!to) return;
        landing = edge
          ? resizedTo(id, from, edge, start, to)
          : movedTo(id, from, start, to, wholeOnly);
        hold({ id, how: edge ? "resize" : "move", title, tone, landing });
      },
      onEnd: (dropped) => {
        setHeld(null);
        if (dropped && landing?.change) latest.current.onReschedule?.(landing.change);
      },
    });
  };

  /** Draws new hours, or whole days, from an empty place on. */
  const draw = (press: React.PointerEvent<HTMLElement>) => {
    const start = pointAt(press.clientX, press.clientY);
    if (!start) return;
    let at: CalendarRange | null = null;
    follow(press, {
      cursor: "draw",
      onDrag: (x, y) => {
        if (!start.whole) glide(y);
        const to = pointAt(x, y);
        if (!to) return;
        at = drawnRange(start, to);
        hold({
          id: "",
          how: "draw",
          title: "New item",
          tone: "gray",
          landing: { at, change: null },
        });
      },
      onEnd: (dropped) => {
        setHeld(null);
        if (dropped && at) latest.current.onAdd?.(at);
      },
    });
  };
  const landed = held?.landing.at;

  const columns = {
    gridTemplateColumns: `calc(var(--spacing) * ${15 + 14 * zones.length}) repeat(${days.length}, minmax(0, 1fr))`,
  };
  const summaryParts = [
    `${dueItems.length} ${dueItems.length === 1 ? "due item" : "due items"}`,
    `${sessions.length} ${sessions.length === 1 ? "session" : "sessions"}`,
  ];

  const lines = placeCalendarLines(
    [
      ...allDayEvents.map(
        (event): CalendarLine => ({
          id: event.id,
          title: event.title,
          tone: event.tone ?? calendarTones.event,
          day: event.day,
          lastDay: event.lastDay,
          past: event.lastDay < today,
          onOpen: onOpenAllDayEvent && (() => onOpenAllDayEvent(event)),
        }),
      ),
      ...dueItems.map(
        (item): CalendarLine => ({
          id: item.id,
          title: item.title,
          tone: item.tone ?? calendarTones.due,
          day: item.dueDay,
          lastDay: item.dueDay,
          timeLabel: item.dueTimeLabel,
          done: item.completed,
          past: item.dueDay < today,
          shortfall: item.shortfall,
          href: item.href,
          onOpen: onOpenDueItem && (() => onOpenDueItem(item)),
        }),
      ),
    ]
      .map((line): CalendarLine => {
        if (!held || !landed || line.id !== held.id) return line;
        if (held.how === "resize") {
          return { ...line, day: landed.day, lastDay: landed.lastDay, lifted: true };
        }
        return held.landing.change ? { ...line, held: true } : line;
      })
      .concat(
        held &&
          landed &&
          !isTimed(landed) &&
          (held.how === "draw" || (held.how === "move" && held.landing.change))
          ? [{ id: held.id, title: held.title, tone: held.tone, ...landed, lifted: true }]
          : [],
      ),
    days,
  );
  const dueIds = new Set(dueItems.map((item) => item.id));
  const allRows = lines.reduce((most, item) => Math.max(most, item.row + 1), 1);
  const folds = Boolean(onAllDayFolded) && allRows > FOLDED_ROWS;
  const folded = folds && allDayFolded && !held;
  const rowsOn = days.map((_, index) =>
    lines.reduce(
      (most, item) =>
        item.start <= index && item.end >= index ? Math.max(most, item.row + 1) : most,
      0,
    ),
  );
  // A day with more than fits gives its last row to the count of the rest.
  const fits = (item: (typeof lines)[number]) =>
    !folded ||
    days.every(
      (_, index) =>
        index < item.start ||
        index > item.end ||
        item.row < (rowsOn[index]! > FOLDED_ROWS ? FOLDED_ROWS - 1 : FOLDED_ROWS),
    );
  const shownLines = lines.filter(fits);
  const lineRows = folded ? FOLDED_ROWS : allRows;
  const hourZones = zones.map((name) => ({
    name,
    label: zoneLabel(clock, name),
    ahead: minutesAhead(clock, name, timeZone),
  }));

  const timedBody = (
    title: string,
    minutes: number,
    startMinute: number,
    endMinute: number,
    live: boolean,
    place?: string,
  ) => {
    const short = isShort(minutes);
    const placed = place && pixelsOf(minutes) >= 60 ? place : "";
    return (
      <span
        className={cn(
          "flex h-full min-w-0 px-1.5",
          short ? "items-center gap-1.5" : "flex-col py-1",
        )}
      >
        <OverflowFadeText
          full
          lines={short ? 1 : titleLines(pixelsOf(minutes) - (placed ? 16 : 0))}
          className={cn("min-w-0", calendarTitleClass)}
        >
          {title}
        </OverflowFadeText>
        <OverflowFadeText className={cn("min-w-0", short && "flex-1", calendarDetailClass)}>
          {short && !live ? formatClock(startMinute) : formatClockRange(startMinute, endMinute)}
        </OverflowFadeText>
        {placed ? (
          <OverflowFadeText className={cn("min-w-0", calendarDetailClass)}>{placed}</OverflowFadeText>
        ) : null}
      </span>
    );
  };

  /** The dragged item, or the new hours, on one of the days it would take. */
  const liftedBlock = (day: DayString) => {
    if (!held || !landed || held.how === "resize" || !isTimed(landed)) return null;
    const part = rangeOn(landed, day);
    if (!part) return null;
    const pos = clampPosition(part.startMinute, part.endMinute, gridStartMinute, gridEndMinute);
    if (!pos) return null;
    return (
      <div
        data-slot="calendar-lifted"
        style={{ top: `${pos.topPercent}%`, height: `${pos.heightPercent}%` }}
        className="absolute inset-x-0 z-[2] pb-0.5 pl-0.5 pt-px"
      >
        <CalendarBlock tone={held.tone} className={cn("h-full", calendarLiftedClass)}>
          {timedBody(
            held.title,
            part.endMinute - part.startMinute,
            landed.startMinute,
            landed.endMinute,
            true,
          )}
        </CalendarBlock>
      </div>
    );
  };

  /** All of a timed item, from the parts of it on the days shown. */
  const timedRangeOf = (id: string): CalendarRange => {
    const parts = [...events, ...sessions]
      .filter((item) => item.id === id)
      .sort((a, b) => a.day.localeCompare(b.day));
    const first = parts[0]!;
    const last = parts.at(-1)!;
    return {
      day: first.day,
      startMinute: first.startMinute,
      lastDay: last.day,
      endMinute: last.endMinute,
    };
  };

  const eventBlock = (event: CalendarMutedEvent) => {
    const body = timedBody(
      event.title,
      event.endMinute - event.startMinute,
      event.startMinute,
      event.endMinute,
      held?.id === event.id,
      event.place,
    );
    return (
      <CalendarBlock
        tone={event.tone ?? calendarTones.event}
        selected={isSelected(event.id)}
        past={isPast(event.day, event.endMinute)}
        data-slot="calendar-muted-event"
        data-calendar-item={event.id}
        className="h-full"
      >
        {onOpenEvent ? (
          <Pressable
            onClick={() => onOpenEvent(event)}
            className="block h-full min-w-0 flex-1 text-left"
          >
            {body}
          </Pressable>
        ) : (
          <div className="min-w-0 flex-1">{body}</div>
        )}
      </CalendarBlock>
    );
  };

  const sessionBlock = (session: CalendarWorkSession) => {
    const completed = Boolean(session.completed);
    const bot = session.actor === "bot";
    const minutes = session.endMinute - session.startMinute;
    const short = isShort(minutes);
    const pixels = pixelsOf(minutes);
    const extras = pixels >= 55 && (session.movedNote || session.attachedPage || session.place);
    const face = !bot ? null : session.botMark ? (
      <AgentFace size="glyph" mark={session.botMark} />
    ) : (
      <BotIcon
        size={14}
        animated={false}
        variant={session.botVariant}
        seed={session.botSeed ?? session.botName ?? session.id}
      />
    );
    const time = short
      ? formatClock(session.startMinute)
      : formatClockRange(session.startMinute, session.endMinute);
    return (
      <CalendarBlock
        tone={session.tone ?? (bot ? calendarTones.bot : calendarTones.session)}
        selected={isSelected(session.id)}
        past={completed || isPast(session.day, session.endMinute)}
        data-slot="calendar-work-session"
        data-calendar-item={session.id}
        data-session-id={session.id}
        data-actor={session.actor}
        className="group/session @container/session h-full"
      >
        <div className="flex min-w-0 flex-1 flex-col">
          <div className={cn("flex min-h-0 min-w-0 flex-1 gap-1.5 pl-1.5", short && "items-center")}>
            <Checkbox
              checked={completed}
              aria-label={`Mark ${session.title} complete`}
              onCheckedChange={(checked) => onToggleSessionComplete?.(session.id, checked === true)}
              className={cn(
                "size-3 [&_svg]:size-2.5 @max-[4.5rem]/session:hidden",
                "border-(--event-detail) hover:border-(--event-title)",
                "data-[state=checked]:border-transparent data-[state=checked]:bg-(--event-detail)",
                "data-[state=checked]:text-charcoal-bg",
                !short && "mt-1.5",
              )}
            />
            <Pressable
              onClick={() => onSelectSession?.(session)}
              className={cn(
                "flex h-full min-w-0 flex-1 pr-1 text-left",
                short ? "items-center gap-1.5" : "flex-col py-1",
              )}
            >
              <OverflowFadeText
                full
                lines={short || extras ? 1 : titleLines(pixels)}
                className={cn("min-w-0 max-w-full", calendarTitleClass, completed && "line-through")}
              >
                {session.title}
              </OverflowFadeText>
              <span className={cn("flex min-w-0 max-w-full items-center gap-1", short && "flex-1")}>
                {face ? <span className="flex shrink-0 items-center">{face}</span> : null}
                <OverflowFadeText className={cn("min-w-0", calendarDetailClass)}>
                  {time}
                </OverflowFadeText>
              </span>
            </Pressable>
          </div>
          {extras ? (
            <div className="flex min-w-0 shrink-0 flex-col items-start pb-1 pl-1.5">
              {session.place ? (
                <OverflowFadeText className={cn("max-w-full", calendarDetailClass)}>
                  {session.place}
                </OverflowFadeText>
              ) : null}
              {session.movedNote ? (
                <OverflowFadeText full className={cn("max-w-full", calendarDetailClass)}>
                  {session.movedNote}
                </OverflowFadeText>
              ) : null}
              {session.attachedPage ? (
                <Pressable
                  aria-label={`Open ${session.attachedPage.title}`}
                  disabled={!onOpenAttachedPage}
                  onClick={() => onOpenAttachedPage?.(session.attachedPage!, session)}
                  className={cn(
                    "flex max-w-full items-center gap-1 rounded-sm hover:text-(--event-title) disabled:opacity-100",
                    calendarDetailClass,
                  )}
                >
                  <FileText aria-hidden="true" className="size-(--ui-icon-detail) shrink-0" />
                  <OverflowFadeText className="min-w-0">{session.attachedPage.title}</OverflowFadeText>
                </Pressable>
              ) : null}
            </div>
          ) : null}
        </div>
        {onMoveSession && !short ? (
          // Over the block's corner, so the title keeps the block's whole width at rest.
          <span className="absolute right-0.5 top-0.5 rounded-md bg-charcoal-card opacity-0 transition-opacity group-hover/session:opacity-100 focus-within:opacity-100">
            <IconButton
              size="sm"
              variant="quiet"
              label={`Move ${session.title}`}
              onClick={() => onMoveSession(session)}
            >
              <ArrowRightLeft />
            </IconButton>
          </span>
        ) : null}
      </CalendarBlock>
    );
  };

  return (
    <section
      ref={root}
      aria-label={label}
      data-slot="calendar-week-grid"
      className={cn("flex min-h-0 min-w-0 flex-1 flex-col", className)}
    >
      {onWeekChange ? (
        <div className="flex shrink-0 items-center justify-between gap-3 px-3 py-2">
          <div className="flex min-w-0 items-baseline gap-2">
            <Text size="control" weight="semibold" tone="bright" className="shrink-0">
              {formatWeekTitle(days)}
            </Text>
            <Text size="meta" tone="muted" className="min-w-0 tabular-nums">
              {summaryParts.join(", ")}
            </Text>
          </div>
          <div className="flex shrink-0 items-center gap-(--ui-control-gap)">
            <IconButton
              label="Previous week"
              onClick={() => onWeekChange(dayString(addDays(dayDate(weekStart), -7)))}
            >
              <ChevronLeft />
            </IconButton>
            <Button variant="quiet" size="sm" onClick={() => onWeekChange(today)}>
              Today
            </Button>
            <IconButton
              label="Next week"
              onClick={() => onWeekChange(dayString(addDays(dayDate(weekStart), 7)))}
            >
              <ChevronRight />
            </IconButton>
          </div>
        </div>
      ) : null}

      {showShortfalls && shortfalls.length > 0 ? (
        <Surface
          tone="card"
          edge="hairline"
          state="waiting"
          radius="xl"
          data-slot="calendar-shortfall"
          role="region"
          aria-label="What won't fit"
          className="mx-3 mb-3 mt-1 grid shrink-0 gap-2 p-3"
        >
          <div className="flex items-center gap-2">
            <TriangleAlert
              aria-hidden="true"
              className="size-(--ui-icon) shrink-0 text-state-waiting"
            />
            <Text size="control" weight="semibold" tone="bright" className="min-w-0 flex-1">
              What won't fit
            </Text>
            <Badge tone="amber">{shortfalls.length}</Badge>
          </div>
          <ul className="m-0 grid list-none gap-1.5 p-0">
            {shortfalls.map((item) => {
              const dueDate = dayDate(item.dueDay);
              const dueLabel = item.dueTimeLabel
                ? `Due ${rangeStartFormat.format(dueDate)}, ${item.dueTimeLabel}`
                : `Due ${rangeStartFormat.format(dueDate)}`;
              return (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-row-hover px-2.5 py-2"
                >
                  <div className="grid min-w-0 flex-1 gap-0.5">
                    <div className="flex min-w-0 items-center gap-2">
                      {onOpenDueItem ? (
                        <Pressable
                          wash="text"
                          onClick={() => onOpenDueItem(item)}
                          className="min-w-0 text-control font-medium text-cream-bright"
                        >
                          <OverflowFadeText full>{item.title}</OverflowFadeText>
                        </Pressable>
                      ) : item.href ? (
                        <InlineLink asChild>
                          <a href={item.href}>{item.title}</a>
                        </InlineLink>
                      ) : (
                        <Text size="control" weight="medium" tone="bright">
                          {item.title}
                        </Text>
                      )}
                      <Text size="caption" tone="muted" className="shrink-0 tabular-nums">
                        {dueLabel}
                      </Text>
                    </div>
                    {item.shortfallReason ? (
                      <Text size="meta" tone="muted" wrap>
                        {item.shortfallReason}
                      </Text>
                    ) : null}
                  </div>
                  <Badge tone="amber">
                    {item.shortfallMinutes
                      ? `${formatShortDuration(item.shortfallMinutes)} short`
                      : "Needs free time"}
                  </Badge>
                </li>
              );
            })}
          </ul>
        </Surface>
      ) : null}

      <div
        ref={scroller}
        data-slot="calendar-week-scroller"
        className="min-h-0 flex-1 overflow-y-auto"
      >
        <div className="sticky top-0 z-[3] bg-charcoal-bg">
          <div
            data-slot="calendar-day-names"
            className="grid border-b border-charcoal-border"
            style={columns}
          >
            <div className="flex min-w-0 items-center justify-end">
              {hourZones.map((item) => (
                <Text
                  key={item.name}
                  size="micro"
                  tone="muted"
                  className="w-14 pr-2 text-right tabular-nums"
                >
                  {item.label}
                </Text>
              ))}
              <Text size="micro" tone="muted" className="pr-2 tabular-nums">
                {zone}
              </Text>
            </div>
            {days.map((day) => {
              const date = dayDate(day);
              const isToday = day === today;
              const name = (
                <>
                  <span>{weekdayFormat.format(date)}</span>
                  <span
                    className={cn(
                      "grid h-5 shrink-0 place-items-center rounded-sm tabular-nums",
                      isToday && cn("min-w-5 px-0.5 font-semibold", calendarNowFill),
                    )}
                  >
                    {date.getDate()}
                  </span>
                </>
              );
              const look = cn(
                "flex h-8 w-full items-center justify-center gap-1 text-caption",
                isToday ? "font-medium text-cream-bright" : "text-cream-muted",
              );
              return (
                <div key={day} data-calendar-day-header={day} className="min-w-0">
                  {onOpenDay ? (
                    <Pressable
                      wash="text"
                      aria-label={fullDayFormat.format(date)}
                      onClick={() => onOpenDay(day)}
                      className={look}
                    >
                      {name}
                    </Pressable>
                  ) : (
                    <div className={look}>{name}</div>
                  )}
                </div>
              );
            })}
          </div>

          <div
            data-slot="calendar-due-strip"
            className="relative max-h-36 overflow-y-auto border-b border-charcoal-border"
          >
            <div aria-hidden={!onAdd} className="absolute inset-0 grid" style={columns}>
              <span />
              {days.map((day) => {
                const cell = "block size-full border-l border-charcoal-border";
                return onAdd ? (
                  <button
                    key={day}
                    type="button"
                    tabIndex={-1}
                    aria-label={`Add all day, ${fullDayFormat.format(dayDate(day))}`}
                    onPointerDown={draw}
                    onDoubleClick={() => onAdd({ day, lastDay: day })}
                    onClick={(event) => {
                      // A click with no pointer behind it comes from a screen reader.
                      if (event.detail === 0) onAdd({ day, lastDay: day });
                      else onPressEmpty?.();
                    }}
                    className={cn(cell, "cursor-default outline-none")}
                  />
                ) : (
                  <span key={day} className={cell} />
                );
              })}
            </div>
            <div
              className="pointer-events-none relative grid gap-y-0.5 py-0.75"
              style={{ ...columns, gridTemplateRows: `repeat(${lineRows}, auto)` }}
            >
              <span className="flex h-5 items-center justify-end pr-2">
                {folds ? (
                  <Pressable
                    wash="text"
                    aria-expanded={!folded}
                    aria-label={folded ? "Show every all-day item" : "Show fewer all-day items"}
                    onClick={() => onAllDayFolded?.(!folded)}
                    className="pointer-events-auto flex items-center gap-0.5 text-micro text-cream-muted"
                  >
                    {folded ? (
                      <ChevronRight aria-hidden="true" className="size-(--ui-icon-detail)" />
                    ) : (
                      <ChevronDown aria-hidden="true" className="size-(--ui-icon-detail)" />
                    )}
                    All-day
                  </Pressable>
                ) : (
                  <Text size="micro" tone="muted">
                    All-day
                  </Text>
                )}
              </span>
              {folded
                ? days.map((day, index) => {
                    const count = lines.filter(
                      (item) => item.start <= index && item.end >= index && !fits(item),
                    ).length;
                    return count ? (
                      <span
                        key={`more:${day}`}
                        style={{ gridColumn: index + 2, gridRow: FOLDED_ROWS }}
                        className="flex min-w-0 pl-0.5 pr-1.5"
                      >
                        <Pressable
                          wash="row"
                          aria-label={`${count} more on ${fullDayFormat.format(dayDate(day))}`}
                          onClick={() => onAllDayFolded?.(false)}
                          className="pointer-events-auto h-5 w-full rounded-sm px-1.5 text-micro text-cream"
                        >
                          {`${count} more`}
                        </Pressable>
                      </span>
                    ) : null;
                  })
                : null}
              {shownLines.map((item) => {
                const { line } = item;
                const due = dueIds.has(line.id);
                const drag = movable
                  ? (press: React.PointerEvent<HTMLElement>, edge?: "start" | "end") =>
                      grab(
                        press,
                        {
                          id: line.id,
                          title: line.title,
                          tone: line.tone,
                          from: { day: line.day, lastDay: line.lastDay },
                          wholeOnly: due,
                        },
                        edge,
                      )
                  : undefined;
                const pull = due ? undefined : drag;
                return (
                  <div
                    key={`${line.id}:${item.start}${line.lifted ? ":lifted" : ""}`}
                    data-due-day={line.day}
                    style={{
                      gridColumn: `${item.start + 2} / ${item.end + 3}`,
                      gridRow: item.row + 1,
                    }}
                    onPointerDown={drag && ((press) => drag(press))}
                    className={cn(
                      "pointer-events-auto relative min-w-0",
                      !item.from && "pl-0.5",
                      !item.to && "pr-1.5",
                    )}
                  >
                    <CalendarLineBlock
                      line={line}
                      selected={isSelected(line.id)}
                      from={item.from}
                      to={item.to}
                    />
                    {pull && !item.from ? (
                      <CalendarEdge
                        edge="start"
                        axis="columns"
                        onPress={pull}
                        onOpen={line.onOpen}
                      />
                    ) : null}
                    {pull && !item.to ? (
                      <CalendarEdge edge="end" axis="columns" onPress={pull} onOpen={line.onOpen} />
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div data-slot="calendar-hour-grid" className="relative grid" style={columns}>
          <div className="relative grid">
            {hours.map((hour, index) => (
              <div key={hour} className={cn("flex items-start justify-end pr-2", hourHeight)}>
                {hourZones.map((item) => (
                  <Text
                    key={item.name}
                    size="micro"
                    tone="muted"
                    className={cn(
                      "w-14 -translate-y-1/2 pr-2 text-right tabular-nums",
                      index === 0 && "invisible",
                    )}
                  >
                    {formatClock((((hour * 60 + item.ahead) % 1440) + 1440) % 1440)}
                  </Text>
                ))}
                {/* A label sits on its hour's line, so the first one would be cut off. The one
                    next to now gives way to the time it is. */}
                <Text
                  size="micro"
                  tone="muted"
                  className={cn(
                    "-translate-y-1/2 tabular-nums",
                    (index === 0 || (nowShown && Math.abs(hour * 60 - current.minute) < 20)) &&
                      "invisible",
                  )}
                >
                  {formatClock(hour * 60)}
                </Text>
              </div>
            ))}
          </div>

          {days.map((day) => {
            // One being pulled stands at its new length, among what it now overlaps.
            const pulled = held?.how === "resize" && landed && isTimed(landed) ? held.id : null;
            const part = pulled && landed ? rangeOn(landed, day) : null;
            const onDay = <Item extends CalendarMutedEvent | CalendarWorkSession>(
              items: readonly Item[],
            ): Item[] => {
              const shown = items.filter((item) => item.day === day && item.id !== pulled);
              const own = part && items.find((item) => item.id === pulled);
              return own ? [...shown, { ...own, day, ...part }] : shown;
            };
            const timed: TimedEntry[] = [
              ...onDay(events).map(
                (event): TimedEntry => ({
                  kind: "event",
                  id: event.id,
                  startMinute: event.startMinute,
                  endMinute: event.endMinute,
                  event,
                }),
              ),
              ...onDay(sessions).map(
                (session): TimedEntry => ({
                  kind: "session",
                  id: session.id,
                  startMinute: session.startMinute,
                  endMinute: session.endMinute,
                  session,
                }),
              ),
            ];
            const dayName = fullDayFormat.format(dayDate(day));
            return (
              <div
                key={day}
                data-calendar-column={day}
                aria-label={dayName}
                className="relative grid min-w-0 border-l border-charcoal-border"
              >
                {hours.map((hour) => {
                  const usable = isHourUsable(day, hour, usableHours);
                  const cell = cn(
                    "block w-full border-b border-charcoal-border last:border-b-0",
                    hourHeight,
                    shadeHours && !usable && "bg-row-hover",
                  );
                  return onAdd ? (
                    <button
                      key={hour}
                      type="button"
                      tabIndex={-1}
                      data-usable={usable ? "true" : "false"}
                      aria-label={`Add at ${formatClock(hour * 60)}, ${dayName}`}
                      onPointerDown={draw}
                      onDoubleClick={(event) => {
                        const box = event.currentTarget.getBoundingClientRect();
                        const late = box.height > 0 && event.clientY - box.top > box.height / 2;
                        const startMinute = hour * 60 + (late ? 30 : 0);
                        onAdd({ day, lastDay: day, startMinute, endMinute: startMinute + 30 });
                      }}
                      onClick={(event) => {
                        // A click with no pointer behind it comes from a screen reader.
                        if (event.detail === 0) {
                          const startMinute = hour * 60;
                          onAdd({ day, lastDay: day, startMinute, endMinute: startMinute + 30 });
                        } else onPressEmpty?.();
                      }}
                      className={cn(cell, "cursor-default outline-none")}
                    />
                  ) : (
                    <div key={hour} data-usable={usable ? "true" : "false"} className={cell} />
                  );
                })}

                {/* The room at a day's end stays free, so there is always a place to press. */}
                <div className="pointer-events-none absolute inset-y-0 left-0 right-1.5">
                  {sideBySide(timed).map(({ entry, column, columns: across }) => {
                    const pos = clampPosition(
                      entry.startMinute,
                      entry.endMinute,
                      gridStartMinute,
                      gridEndMinute,
                    );
                    if (!pos) return null;
                    const source = entry.kind === "event" ? entry.event : entry.session;
                    const open =
                      entry.kind === "event"
                        ? onOpenEvent && (() => onOpenEvent(entry.event))
                        : onSelectSession && (() => onSelectSession(entry.session));
                    const drag = movable
                      ? (press: React.PointerEvent<HTMLElement>, edge?: "start" | "end") =>
                          grab(
                            press,
                            {
                              id: entry.id,
                              title: source.title,
                              tone:
                                source.tone ??
                                (entry.kind === "event"
                                  ? calendarTones.event
                                  : entry.session.actor === "bot"
                                    ? calendarTones.bot
                                    : calendarTones.session),
                              from: timedRangeOf(entry.id),
                            },
                            edge,
                          )
                      : undefined;
                    // An item that runs on past the days shown, or past midnight, has no end here.
                    const whole = drag && (pulled === entry.id ? landed : timedRangeOf(entry.id));
                    const starts =
                      whole?.day === day && !(day === days[0] && entry.startMinute === 0);
                    const ends =
                      whole?.lastDay === day && !(day === days.at(-1) && entry.endMinute === 1440);
                    return (
                      <div
                        key={`${entry.kind}:${entry.id}`}
                        onPointerDown={drag && ((press) => drag(press))}
                        style={{
                          top: `${pos.topPercent}%`,
                          height: `${pos.heightPercent}%`,
                          left: `${(column / across) * 100}%`,
                          width: `${100 / across}%`,
                        }}
                        className={cn(
                          "pointer-events-auto absolute pb-0.5 pl-0.5 pt-px",
                          held?.how === "move" && held.id === entry.id && calendarHeldClass,
                        )}
                      >
                        {entry.kind === "event"
                          ? eventBlock(entry.event)
                          : sessionBlock(entry.session)}
                        {drag && starts && pixelsOf(entry.endMinute - entry.startMinute) >= 16 ? (
                          <CalendarEdge edge="start" axis="rows" onPress={drag} onOpen={open} />
                        ) : null}
                        {drag && ends ? (
                          <CalendarEdge edge="end" axis="rows" onPress={drag} onOpen={open} />
                        ) : null}
                      </div>
                    );
                  })}
                  {liftedBlock(day)}
                </div>

                {nowShown && day === today ? (
                  <div
                    data-slot="calendar-now-line"
                    aria-hidden="true"
                    style={{ top: `${nowPercent}%` }}
                    className="pointer-events-none absolute inset-x-0 z-[2] flex -translate-y-1/2 items-center"
                  >
                    <span className="-ml-px h-2.5 w-0.75 shrink-0 rounded-full bg-tone-red" />
                    <span className="h-0.5 flex-1 bg-tone-red" />
                  </div>
                ) : null}
              </div>
            );
          })}

          {nowShown ? (
            <div
              style={{ ...columns, top: `${nowPercent}%` }}
              className="pointer-events-none absolute inset-x-0 z-[1] grid -translate-y-1/2 items-center"
            >
              <span className="flex justify-end pr-1">
                <span
                  data-slot="calendar-now-label"
                  className={cn(
                    "whitespace-nowrap rounded-sm px-1 text-micro font-medium tabular-nums",
                    calendarNowFill,
                  )}
                >
                  {formatClock(current.minute)}
                </span>
              </span>
              <span aria-hidden="true" className="col-span-full col-start-2 h-px bg-tone-red/35" />
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
