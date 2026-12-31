import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, X } from "lucide-react";
import * as React from "react";
import { cn } from "../classNames";
import { IconButton } from "../controls/IconButton";
import { Text } from "../display/Text";
import {
  addDays,
  addMonths,
  dayDate,
  dayLabel,
  dayString,
  startOfDay,
  weekNumberOf,
  weekStartOf,
  type DayString,
  type WeekStart,
} from "@misty-ui/shared/patterns/dayStrings";
import { calendarNowFill } from "./CalendarBlock";
import { Command, CommandInput, CommandItem, CommandList, CommandSeparator } from "../overlays/Command";

export { addDays, dayDate, dayLabel, dayString, weekNumberOf, weekStartOf, type DayString, type WeekStart } from "@misty-ui/shared/patterns/dayStrings";

const weekdayNames = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const monthNames = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];

function monthIndex(word: string) {
  if (word.length < 3) return -1;
  return monthNames.findIndex((name) => name.startsWith(word));
}

function validDate(year: number, month: number, day: number): Date | null {
  const date = new Date(year, month, day);
  return date.getFullYear() === year && date.getMonth() === month && date.getDate() === day ? date : null;
}

function withYear(month: number, day: number, year: number | undefined, today: Date): Date | null {
  if (year !== undefined) return validDate(year, month, day);
  const date = validDate(today.getFullYear(), month, day);
  if (date && date < today) return validDate(today.getFullYear() + 1, month, day);
  return date;
}

/**
 * Reads a date typed in plain words, as Kaneo's and Linear's pickers do: `today`, `tomorrow` (`tmr`),
 * `next week`, `next month`, `weekend`, `in 3 days`, `3d`, `2w`, `+1m`, a weekday (`fri`, `next mon`,
 * the next one to come, past `after` when given), a month and day (`oct 21`, `21 October`, `dec 3rd
 * 2027`) or an ISO day. A month and day already past rolls to next year. Gives null for anything
 * else, or for a day that doesn't exist.
 */
export function parseDateQuery(
  query: string,
  options: { now?: Date; weekStart?: WeekStart; after?: DayString } = {},
): DayString | null {
  const today = startOfDay(options.now ?? new Date());
  const weekStart = options.weekStart ?? 1;
  const text = query.trim().toLowerCase().replace(/,/g, " ").replace(/\s+/g, " ");
  if (!text) return null;
  const done = (date: Date | null) => (date ? dayString(date) : null);
  if (["today", "tod", "now"].includes(text)) return done(today);
  if (["tomorrow", "tmr", "tmrw", "tom"].includes(text)) return done(addDays(today, 1));
  if (text === "next week") return done(addDays(weekStartOf(today, weekStart), 7));
  if (text === "next month") return done(new Date(today.getFullYear(), today.getMonth() + 1, 1));
  if (text === "weekend" || text === "this weekend") {
    const day = today.getDay();
    return done(day === 0 || day === 6 ? today : addDays(today, 6 - day));
  }
  const iso = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (iso) return done(validDate(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])));
  const relative = text.match(/^(?:in\s+|\+)?(\d{1,3})\s*(d|day|days|w|wk|week|weeks|m|mo|month|months)$/);
  if (relative) {
    const count = Number(relative[1]);
    const unit = relative[2][0];
    if (unit === "d") return done(addDays(today, count));
    if (unit === "w") return done(addDays(today, count * 7));
    return done(addMonths(today, count));
  }
  const weekday = text.match(/^(?:(next|this|on)\s+)?([a-z]{2,})$/);
  if (weekday) {
    const index = weekdayNames.findIndex((name) => name.startsWith(weekday[2]));
    if (index >= 0) {
      let date = addDays(today, ((index - today.getDay() + 7) % 7) || 7);
      if (weekday[1] === "next" && date < addDays(weekStartOf(today, weekStart), 7)) date = addDays(date, 7);
      if (options.after) while (dayString(date) < options.after) date = addDays(date, 7);
      return done(date);
    }
  }
  const monthDay = text.match(/^([a-z]{3,})\s+(\d{1,2})(?:st|nd|rd|th)?(?:\s+(\d{4}))?$/);
  if (monthDay) {
    const month = monthIndex(monthDay[1]);
    if (month >= 0)
      return done(withYear(month, Number(monthDay[2]), monthDay[3] ? Number(monthDay[3]) : undefined, today));
  }
  const dayMonth = text.match(/^(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,})(?:\s+(\d{4}))?$/);
  if (dayMonth) {
    const month = monthIndex(dayMonth[2]);
    if (month >= 0)
      return done(withYear(month, Number(dayMonth[1]), dayMonth[3] ? Number(dayMonth[3]) : undefined, today));
  }
  return null;
}

const longFormat = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
const monthFormat = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" });
const narrowFormat = new Intl.DateTimeFormat(undefined, { weekday: "narrow" });
const shortFormat = new Intl.DateTimeFormat(undefined, { weekday: "short" });

export type MonthGridProps = {
  /** The month shown, as any day in it. */
  month: DayString;
  onMonthChange(month: DayString): void;
  /** The picked day, filled. */
  value?: DayString;
  /** Days marked with a dot under their number: the other end of a range, the next repeats. */
  marked?: ReadonlyArray<DayString>;
  /** Days before `min` or after `max` can't be picked. */
  min?: DayString;
  max?: DayString;
  weekStart?: WeekStart;
  /** Starts each week with its number. */
  weekNumbers?: boolean;
  onPick(day: DayString): void;
  /** What the grid picks, for screen readers ("Due date"). */
  label: string;
  /**
   * `sidebar` is a calendar's own month beside its days: its month and year on the left of its
   * arrows, two letters to a weekday, today's number on red as in the calendar, and the days in
   * `band` as one bar.
   */
  look?: "picker" | "sidebar";
  /** The days the calendar beside it shows, first and last. */
  band?: { from: DayString; to: DayString };
  /** Today, where the calendar's time zone has another than this computer's. */
  today?: DayString;
};

/**
 * A month of days to pick one from, as a calendar's grid: the month and year with the months either
 * side, the weekdays' initials from the person's own first day of the week, then six weeks of days.
 * Days of the months either side are muted, today is bright, the picked day is filled with the
 * primary look, and days out of `min`…`max` are disabled. Arrow keys move a day or a week, Page
 * Up and Page Down a month, Enter picks. A picker's own grid sits in a `DatePickerMenu`, and
 * `look="sidebar"` stands beside a calendar to jump around it; a whole month of tasks is a
 * calendar page instead.
 */
export function MonthGrid({
  month,
  onMonthChange,
  value,
  marked = [],
  min,
  max,
  weekStart = 1,
  weekNumbers = false,
  onPick,
  label,
  look = "picker",
  band,
  today: givenToday,
}: MonthGridProps) {
  const sidebar = look === "sidebar";
  const shown = dayDate(month);
  const first = new Date(shown.getFullYear(), shown.getMonth(), 1);
  const start = weekStartOf(first, weekStart);
  const today = givenToday ?? dayString(new Date());
  const days = Array.from({ length: 42 }, (_, index) => dayString(addDays(start, index)));
  const [focus, setFocus] = React.useState<DayString>(value ?? today);
  const grid = React.useRef<HTMLDivElement>(null);
  const inMonth = (day: DayString | undefined) => {
    if (!day) return false;
    const date = dayDate(day);
    return date.getMonth() === shown.getMonth() && date.getFullYear() === shown.getFullYear();
  };
  const stop = inMonth(focus) ? focus : inMonth(value) ? value! : dayString(first);
  const outOfRange = (day: DayString) => Boolean((min && day < min) || (max && day > max));
  const move = (next: DayString) => {
    setFocus(next);
    const date = dayDate(next);
    if (date.getMonth() !== shown.getMonth() || date.getFullYear() !== shown.getFullYear()) onMonthChange(next);
    requestAnimationFrame(() =>
      grid.current?.querySelector<HTMLElement>(`[data-day="${next}"]`)?.focus(),
    );
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (event.key in steps) {
      event.preventDefault();
      move(dayString(addDays(dayDate(focus), steps[event.key])));
    } else if (event.key === "PageUp" || event.key === "PageDown") {
      event.preventDefault();
      move(dayString(addMonths(dayDate(focus), event.key === "PageUp" ? -1 : 1)));
    }
  };
  const weekdays = Array.from({ length: 7 }, (_, index) =>
    sidebar
      ? shortFormat.format(addDays(start, index)).slice(0, 2)
      : narrowFormat.format(addDays(start, index)),
  );
  const columns = weekNumbers
    ? { gridTemplateColumns: "calc(var(--spacing) * 6) repeat(7, minmax(0, 1fr))" }
    : undefined;
  const inBand = (day: DayString) => Boolean(band && day >= band.from && day <= band.to);
  return (
    <div data-slot="month-grid" data-look={look} className="grid gap-1 p-1">
      <div className={cn("flex items-center gap-1 pl-2", sidebar ? "h-7" : "h-8")}>
        <Text
          size={sidebar ? "meta" : "control"}
          weight="medium"
          tone={sidebar ? "bright" : undefined}
          className="min-w-0 flex-1"
        >
          {monthFormat.format(shown)}
        </Text>
        <IconButton label="Previous month" size="sm" onClick={() => onMonthChange(dayString(addMonths(first, -1)))}>
          {sidebar ? <ChevronUp /> : <ChevronLeft />}
        </IconButton>
        <IconButton label="Next month" size="sm" onClick={() => onMonthChange(dayString(addMonths(first, 1)))}>
          {sidebar ? <ChevronDown /> : <ChevronRight />}
        </IconButton>
      </div>
      <div aria-hidden className="grid grid-cols-7" style={columns}>
        {weekNumbers ? <span /> : null}
        {weekdays.map((name, index) => (
          <span key={index} className={cn(
              "grid h-6 place-items-center text-cream-muted",
              sidebar ? "text-micro" : "text-caption",
            )}
          >
            {name}
          </span>
        ))}
      </div>
      <div ref={grid} role="grid" aria-label={label} className={cn("grid grid-cols-7", sidebar ? "gap-y-px" : "gap-px")} style={columns} onKeyDown={onKeyDown}>
        {days.map((day, index) => {
          const date = dayDate(day);
          const outside = date.getMonth() !== shown.getMonth();
          const picked = day === value;
          const disabled = outOfRange(day);
          return (
            <React.Fragment key={day}>
              {weekNumbers && index % 7 === 0 ? (
                <span
                  role="rowheader"
                  aria-label={`Week ${weekNumberOf(day)}`}
                  className="grid place-items-center text-micro tabular-nums text-cream-muted"
                >
                  {weekNumberOf(day)}
                </span>
              ) : null}
              <button
                type="button"
                role="gridcell"
                data-day={day}
                aria-selected={picked}
                aria-label={longFormat.format(date)}
                aria-current={day === today ? "date" : undefined}
                disabled={disabled}
                tabIndex={day === stop ? 0 : -1}
                onClick={() => onPick(day)}
                onFocus={() => setFocus(day)}
                className={cn(
                  "group/day relative grid place-items-center tabular-nums outline-none transition-colors",
                  sidebar ? "h-6 text-caption" : "h-8 rounded-md text-meta",
                  sidebar && inBand(day) && "bg-control-hover",
                  sidebar && (day === band?.from || index % 7 === 0) && "rounded-l-md",
                  sidebar && (day === band?.to || index % 7 === 6) && "rounded-r-md",
                  outside ? "text-cream-muted" : "text-cream",
                  day === today && !picked && "font-semibold text-cream-bright",
                  sidebar
                    ? null
                    : picked
                    ? "bg-cream-bright text-charcoal-bg"
                    : "hover:bg-control-hover focus-visible:bg-control-hover",
                  disabled && "pointer-events-none opacity-40",
                )}
              >
                {sidebar ? (
                  <span
                    className={cn(
                      "grid h-5 min-w-5 place-items-center rounded-sm px-0.5",
                      day === today
                        ? calendarNowFill
                        : "group-hover/day:bg-control-hover group-focus-visible/day:bg-control-hover",
                    )}
                  >
                    {date.getDate()}
                  </span>
                ) : (
                  date.getDate()
                )}
                {marked.includes(day) && !picked ? (
                  <span aria-hidden className="absolute bottom-1 size-1 rounded-full bg-cream-muted" />
                ) : null}
              </button>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}

export type DatePickerMenuProps = {
  /** The day picked now, or "" for none. */
  value: DayString;
  /** A day, or "" when Clear is chosen. */
  onChange(day: DayString): void;
  /** The search's placeholder, naming what it sets: "Set due date…". */
  placeholder: string;
  /** What the grid picks, for screen readers: "Due date". */
  label: string;
  min?: DayString;
  max?: DayString;
  /** Days marked on the grid, such as the other end of a range or the next repeats. */
  marked?: ReadonlyArray<DayString>;
  weekStart?: WeekStart;
  /** Leave Clear out, for a date that must have a value. */
  required?: boolean;
  /** Says why a typed day can't be picked ("Oct 2 is before the start date"); defaults to one built from `min` and `max`. */
  rangeNote?(day: DayString): string;
  /** A line under the list, such as "Starts Oct 2"; it stays put as the grid opens. */
  footer?: React.ReactNode;
};

/**
 * Picking a day, as Kaneo's and Linear's date pickers do, inside a `Popover kind="flush"`: a search
 * that reads what is typed in plain words (`parseDateQuery`: "fri", "in 3 days", "oct 21") and pins
 * that day on top, then Today, Tomorrow, This weekend and Next week with their dates, "Pick a date"
 * that turns the list into a `MonthGrid` (Escape or Back returns), and Clear while a day is picked.
 * Days out of `min`…`max` are left out of the list, and a typed one says why. The trigger is the
 * caller's (a `MenuTrigger` in a `PopoverTrigger`); the popover closes as the caller sees fit after
 * `onChange`.
 */
export function DatePickerMenu({
  value,
  onChange,
  placeholder,
  label,
  min,
  max,
  marked = [],
  weekStart = 1,
  required = false,
  rangeNote,
  footer,
}: DatePickerMenuProps) {
  const [query, setQuery] = React.useState("");
  const [grid, setGrid] = React.useState(false);
  const [month, setMonth] = React.useState<DayString>(value || dayString(new Date()));
  const today = startOfDay(new Date());
  const inRange = (day: DayString) => !(min && day < min) && !(max && day > max);
  const typed = parseDateQuery(query, { weekStart, after: min });
  const note = (day: DayString) =>
    rangeNote?.(day) ??
    (min && day < min ? `${dayLabel(day)} is too early` : `${dayLabel(day)} is too late`);
  const sunday = today.getDay() === 0;
  const saturday = today.getDay() === 6;
  const presets = [
    { name: "Today", day: dayString(today) },
    { name: "Tomorrow", day: dayString(addDays(today, 1)) },
    { name: "This weekend", day: dayString(saturday || sunday ? today : addDays(today, 6 - today.getDay())) },
    { name: "Next week", day: dayString(addDays(weekStartOf(today, weekStart), 7)) },
  ].filter((item, index, all) => inRange(item.day) && all.findIndex((other) => other.day === item.day) === index);
  const words = query.trim().toLowerCase();
  const shownPresets = words ? presets.filter((item) => item.name.toLowerCase().includes(words)) : presets;

  if (grid)
    return (
      <div
        data-slot="date-picker-grid"
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            setGrid(false);
          }
        }}
      >
        <div className="flex h-9 items-center gap-1 border-b border-charcoal-border px-1">
          <IconButton label="Back to the list" size="sm" onClick={() => setGrid(false)}>
            <ChevronLeft />
          </IconButton>
          <Text size="control" tone="muted" className="min-w-0 flex-1">
            {label}
          </Text>
        </div>
        <MonthGrid
          label={label}
          month={month}
          onMonthChange={setMonth}
          value={value || undefined}
          marked={marked}
          min={min}
          max={max}
          weekStart={weekStart}
          onPick={onChange}
        />
        {footer ? <div className="border-t border-charcoal-border px-3 py-2 text-meta text-cream-muted">{footer}</div> : null}
      </div>
    );

  return (
    <Command shouldFilter={false} loop data-slot="date-picker" className="bg-transparent">
      <CommandInput
        autoFocus
        value={query}
        onValueChange={setQuery}
        placeholder={placeholder}
        aria-label={placeholder}
      />
      <CommandList className="max-h-none p-1">
        {typed ? (
          inRange(typed) ? (
            <CommandItem
              value={`typed-${typed}`}
              label={dayLabel(typed)}
              checked={typed === value}
              onSelect={() => onChange(typed)}
            />
          ) : (
            <CommandItem value={`typed-${typed}`} label={dayLabel(typed)} disabled reason={note(typed)} />
          )
        ) : null}
        {shownPresets.map((item) => (
          <CommandItem
            key={item.name}
            value={item.name}
            label={item.name}
            shortcut={dayLabel(item.day)}
            checked={item.day === value}
            onSelect={() => onChange(item.day)}
          />
        ))}
        <CommandItem value="pick" icon={CalendarDays} label="Pick a date" onSelect={() => setGrid(true)} />
        {value && !required ? (
          <>
            <CommandSeparator />
            <CommandItem value="clear" icon={X} label="Clear" onSelect={() => onChange("")} />
          </>
        ) : null}
      </CommandList>
      {footer ? <div className="border-t border-charcoal-border px-3 py-2 text-meta text-cream-muted">{footer}</div> : null}
    </Command>
  );
}
