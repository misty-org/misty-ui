import {
  ArrowRightLeft,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  TriangleAlert,
} from "lucide-react";
import * as React from "react";
import { cn } from "../class_names";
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
import { OverflowFadeText } from "../layout/OverflowFadeText";
import { addDays, dayDate, dayString, type DayString } from "./day_strings";
import {
  formatHourLabel,
  formatMinuteRange,
  formatShortDuration,
  isHourUsable,
  shortfallDueItems,
  weekDaysFrom,
  type CalendarAttachedPage,
  type CalendarDueItem,
  type CalendarMutedEvent,
  type CalendarWorkSession,
  type UsableHoursRange,
  type UsableHoursWindow,
} from "./calendar_plan_model";

export {
  formatHourLabel,
  formatMinuteRange,
  formatShortDuration,
  isHourUsable,
  shortfallDueItems,
  weekDaysFrom,
  type CalendarAttachedPage,
  type CalendarDueItem,
  type CalendarMutedEvent,
  type CalendarWorkSession,
  type UsableHoursRange,
  type UsableHoursWindow,
};

export interface CalendarWeekGridProps {
  /** First day of the 7-day week to render. */
  weekStart: DayString;
  /** Called when navigating to another week (previous, today, next). */
  onWeekChange?: (nextWeekStart: DayString) => void;
  /** Assignments and tasks due during or near the week; shown in the all-day strip and shortfall callout. */
  dueItems: readonly CalendarDueItem[];
  /** Existing muted calendar events shown behind work sessions. */
  events?: readonly CalendarMutedEvent[];
  /** Checkable Bot and owner work sessions scheduled across the week. */
  sessions: readonly CalendarWorkSession[];
  /** Hours of the day where work may be scheduled; outside hours are softly shaded. */
  usableHours?: UsableHoursWindow;
  /** First visible hour on the grid (0 to 23). Defaults to 7. */
  startHour?: number;
  /** Last visible hour on the grid (1 to 24). Defaults to 22. */
  endHour?: number;
  /** Override for the current day highlight; defaults to today. */
  today?: DayString;
  /** Called when a due item is opened. */
  onOpenDueItem?: (item: CalendarDueItem) => void;
  /** Called when a muted calendar event is opened. */
  onOpenEvent?: (event: CalendarMutedEvent) => void;
  /** Called when a work session card is clicked. */
  onSelectSession?: (session: CalendarWorkSession) => void;
  /** Called when a work session checkbox is toggled. */
  onToggleSessionComplete?: (sessionId: string, completed: boolean) => void;
  /** Called when the Move control on a work session is clicked. */
  onMoveSession?: (session: CalendarWorkSession) => void;
  /** Called when an attached Space page pill on a work session is clicked. */
  onOpenAttachedPage?: (page: CalendarAttachedPage, session: CalendarWorkSession) => void;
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

/**
 * Seven-day private calendar week view with an all-day due-items strip, usable-hours background
 * shading, muted calendar events, checkable Bot and owner work sessions (with Bot face,
 * moved-session badges, attached-page pills, and Move/Complete callbacks), and a dedicated
 * "What won't fit" shortfall callout when any due item lacks free time.
 *
 * ```tsx
 * <CalendarWeekGrid weekStart="2026-12-21" dueItems={due} events={events} sessions={sessions}
 *   onToggleSessionComplete={toggleComplete} onMoveSession={moveSession} />
 * ```
 */
export function CalendarWeekGrid({
  weekStart,
  onWeekChange,
  dueItems,
  events = [],
  sessions,
  usableHours = { startHour: 8, endHour: 19 },
  startHour = 7,
  endHour = 22,
  today: givenToday,
  onOpenDueItem,
  onOpenEvent,
  onSelectSession,
  onToggleSessionComplete,
  onMoveSession,
  onOpenAttachedPage,
  label = "Private calendar week",
  className,
}: CalendarWeekGridProps) {
  const days = React.useMemo(() => weekDaysFrom(weekStart), [weekStart]);
  const today = givenToday ?? dayString(new Date());
  const shortfalls = React.useMemo(() => shortfallDueItems(dueItems), [dueItems]);

  const safeStart = Math.max(0, Math.min(22, Math.floor(startHour)));
  const safeEnd = Math.max(safeStart + 1, Math.min(24, Math.ceil(endHour)));
  const hours = React.useMemo(
    () => Array.from({ length: safeEnd - safeStart }, (_, index) => safeStart + index),
    [safeStart, safeEnd],
  );
  const gridStartMinute = safeStart * 60;
  const gridEndMinute = safeEnd * 60;

  const summaryParts = [
    `${dueItems.length} ${dueItems.length === 1 ? "due item" : "due items"}`,
    `${sessions.length} ${sessions.length === 1 ? "session" : "sessions"}`,
  ];

  return (
    <section
      aria-label={label}
      data-slot="calendar-week-grid"
      className={cn("flex min-h-0 min-w-0 flex-1 flex-col gap-3", className)}
    >
      <div className="flex shrink-0 items-center justify-between gap-3">
        <div className="flex min-w-0 items-baseline gap-2">
          <Text size="control" weight="semibold" tone="bright" className="shrink-0">
            {formatWeekTitle(days)}
          </Text>
          <Text size="meta" tone="muted" className="min-w-0 tabular-nums">
            {summaryParts.join(", ")}
          </Text>
        </div>
        {onWeekChange ? (
          <div className="flex shrink-0 items-center gap-0.5">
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
        ) : null}
      </div>

      {shortfalls.length > 0 ? (
        <Surface
          tone="card"
          edge="hairline"
          state="waiting"
          radius="xl"
          data-slot="calendar-shortfall"
          role="region"
          aria-label="What won't fit"
          className="grid gap-2 p-3"
        >
          <div className="flex items-center gap-2">
            <TriangleAlert aria-hidden="true" className="size-(--ui-icon) shrink-0 text-state-waiting" />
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

      <Surface
        tone="page"
        edge="hairline"
        radius="xl"
        className="flex min-h-0 flex-1 flex-col overflow-hidden"
      >
        <div className="grid shrink-0 grid-cols-8 border-b border-charcoal-border bg-charcoal-card">
          <div className="flex items-center px-2 py-2">
            <Text size="caption" tone="muted">
              Time
            </Text>
          </div>
          {days.map((day) => {
            const date = dayDate(day);
            const isToday = day === today;
            return (
              <div
                key={day}
                data-calendar-day-header={day}
                className="flex items-center justify-between gap-1 border-l border-charcoal-border px-2 py-2"
              >
                <Text size="caption" tone={isToday ? "bright" : "muted"}>
                  {weekdayFormat.format(date)}
                </Text>
                <span
                  className={cn(
                    "grid size-6 shrink-0 place-items-center rounded-full text-caption tabular-nums",
                    isToday ? "bg-cream-bright font-semibold text-charcoal-bg" : "text-cream",
                  )}
                >
                  {date.getDate()}
                </span>
              </div>
            );
          })}
        </div>

        <div
          data-slot="calendar-due-strip"
          className="grid shrink-0 grid-cols-8 border-b border-charcoal-border bg-charcoal-card"
        >
          <div className="flex items-start px-2 py-2">
            <Text size="caption" tone="muted">
              Due
            </Text>
          </div>
          {days.map((day) => {
            const itemsForDay = dueItems.filter((item) => item.dueDay === day);
            return (
              <div
                key={day}
                data-due-day={day}
                className="flex min-w-0 flex-col gap-1 border-l border-charcoal-border p-1.5"
              >
                {itemsForDay.map((item) => {
                  const hasShortfall = Boolean(item.shortfall && !item.completed);
                  const content = (
                    <span className="grid min-w-0 gap-0.5">
                      <span className="flex min-w-0 items-center gap-1">
                        <OverflowFadeText
                          full
                          className={cn(
                            "min-w-0 flex-1 text-caption font-medium",
                            item.completed ? "text-cream-muted line-through" : "text-cream-bright",
                          )}
                        >
                          {item.title}
                        </OverflowFadeText>
                        {item.href || onOpenDueItem ? (
                          <ExternalLink
                            aria-hidden="true"
                            className="size-(--ui-icon-detail) shrink-0 text-cream-muted"
                          />
                        ) : null}
                      </span>
                      <span className="flex flex-wrap items-center gap-1">
                        {item.dueTimeLabel ? (
                          <Text size="micro" tone="muted" className="tabular-nums">
                            {item.dueTimeLabel}
                          </Text>
                        ) : null}
                        {item.linkLabel ? (
                          <Text size="micro" tone="muted">
                            {item.linkLabel}
                          </Text>
                        ) : null}
                        {hasShortfall ? <Badge tone="amber">Shortfall</Badge> : null}
                      </span>
                    </span>
                  );
                  return (
                    <Surface
                      key={item.id}
                      tone={hasShortfall ? "card" : "faint"}
                      edge="hairline"
                      state={hasShortfall ? "waiting" : undefined}
                      radius="md"
                      className="min-w-0 overflow-hidden"
                    >
                      {onOpenDueItem ? (
                        <Pressable
                          wash="control"
                          onClick={() => onOpenDueItem(item)}
                          className="block w-full min-w-0 px-2 py-1"
                        >
                          {content}
                        </Pressable>
                      ) : item.href ? (
                        <InlineLink asChild className="block w-full min-w-0 px-2 py-1 no-underline">
                          <a href={item.href}>{content}</a>
                        </InlineLink>
                      ) : (
                        <div className="px-2 py-1">{content}</div>
                      )}
                    </Surface>
                  );
                })}
              </div>
            );
          })}
        </div>

        <div
          data-slot="calendar-hour-grid"
          className="grid min-h-0 flex-1 grid-cols-8 overflow-y-auto"
        >
          <div className="grid">
            {hours.map((hour) => (
              <div
                key={hour}
                className="flex h-12 items-start justify-end border-b border-charcoal-border px-2 pt-1 last:border-b-0"
              >
                <Text size="caption" tone="muted" className="tabular-nums">
                  {formatHourLabel(hour)}
                </Text>
              </div>
            ))}
          </div>

          {days.map((day) => {
            const dayEvents = events.filter((event) => event.day === day);
            const daySessions = sessions.filter((session) => session.day === day);
            return (
              <div
                key={day}
                data-calendar-column={day}
                aria-label={fullDayFormat.format(dayDate(day))}
                className="relative grid min-w-0 border-l border-charcoal-border"
              >
                {hours.map((hour) => {
                  const usable = isHourUsable(day, hour, usableHours);
                  return (
                    <div
                      key={hour}
                      data-usable={usable ? "true" : "false"}
                      className={cn(
                        "h-12 border-b border-charcoal-border last:border-b-0",
                        usable ? "bg-charcoal-bg" : "bg-row-hover",
                      )}
                    />
                  );
                })}

                {dayEvents.map((event) => {
                  const pos = clampPosition(
                    event.startMinute,
                    event.endMinute,
                    gridStartMinute,
                    gridEndMinute,
                  );
                  if (!pos) return null;
                  const body = (
                    <span className="grid min-w-0 gap-0.5 px-1.5 py-1">
                      <OverflowFadeText full className="text-caption text-cream-muted">
                        {event.title}
                      </OverflowFadeText>
                      <Text size="micro" tone="muted" className="tabular-nums">
                        {formatMinuteRange(event.startMinute, event.endMinute)}
                      </Text>
                    </span>
                  );
                  return (
                    <div
                      key={event.id}
                      data-slot="calendar-muted-event"
                      style={{
                        top: `${pos.topPercent}%`,
                        height: `${pos.heightPercent}%`,
                      }}
                      className="absolute inset-x-1 overflow-hidden py-0.5"
                    >
                      <Surface
                        tone="faint"
                        edge="hairline"
                        radius="md"
                        className="h-full min-w-0 overflow-hidden"
                      >
                        {onOpenEvent ? (
                          <Pressable
                            wash="row"
                            onClick={() => onOpenEvent(event)}
                            className="block size-full min-w-0"
                          >
                            {body}
                          </Pressable>
                        ) : (
                          body
                        )}
                      </Surface>
                    </div>
                  );
                })}

                {daySessions.map((session) => {
                  const pos = clampPosition(
                    session.startMinute,
                    session.endMinute,
                    gridStartMinute,
                    gridEndMinute,
                  );
                  if (!pos) return null;
                  const completed = Boolean(session.completed);
                  return (
                    <div
                      key={session.id}
                      data-slot="calendar-work-session"
                      data-session-id={session.id}
                      data-actor={session.actor}
                      style={{
                        top: `${pos.topPercent}%`,
                        height: `${pos.heightPercent}%`,
                      }}
                      className="absolute inset-x-1 overflow-hidden py-0.5"
                    >
                      <Surface
                        tone="card"
                        edge="strong"
                        radius="md"
                        dimmed={completed}
                        className="flex h-full min-w-0 flex-col gap-1 overflow-hidden p-1.5"
                      >
                        <div className="flex min-w-0 items-start gap-1.5">
                          <Checkbox
                            checked={completed}
                            aria-label={`Mark ${session.title} complete`}
                            onCheckedChange={(checked) =>
                              onToggleSessionComplete?.(session.id, checked === true)
                            }
                            className="mt-0.5"
                          />
                          <Pressable
                            wash="text"
                            onClick={() => onSelectSession?.(session)}
                            className="grid min-w-0 flex-1 gap-0.5"
                          >
                            <span className="flex min-w-0 items-center gap-1">
                              {session.actor === "bot" ? (
                                session.botMark ? (
                                  <AgentFace size="glyph" mark={session.botMark} />
                                ) : (
                                  <BotIcon
                                    size={16}
                                    animated={false}
                                    variant={session.botVariant}
                                    seed={session.botSeed ?? session.botName ?? session.id}
                                  />
                                )
                              ) : null}
                              <OverflowFadeText
                                full
                                className={cn(
                                  "min-w-0 flex-1 text-caption font-medium",
                                  completed ? "text-cream-muted line-through" : "text-cream-bright",
                                )}
                              >
                                {session.title}
                              </OverflowFadeText>
                            </span>
                            <Text size="micro" tone="muted" className="tabular-nums">
                              {session.actor === "bot" && session.botName
                                ? `${session.botName}, ${formatMinuteRange(session.startMinute, session.endMinute)}`
                                : formatMinuteRange(session.startMinute, session.endMinute)}
                            </Text>
                          </Pressable>
                          {onMoveSession ? (
                            <IconButton
                              size="sm"
                              variant="quiet"
                              label={`Move ${session.title}`}
                              onClick={() => onMoveSession(session)}
                            >
                              <ArrowRightLeft />
                            </IconButton>
                          ) : null}
                        </div>

                        {session.movedNote || session.attachedPage ? (
                          <div className="flex min-w-0 flex-wrap items-center gap-1">
                            {session.movedNote ? (
                              <Badge tone="amber">{session.movedNote}</Badge>
                            ) : null}
                            {session.attachedPage ? (
                              onOpenAttachedPage ? (
                                <Pressable
                                  wash="control"
                                  aria-label={`Open ${session.attachedPage.title}`}
                                  onClick={() =>
                                    onOpenAttachedPage(session.attachedPage!, session)
                                  }
                                  className="rounded-sm"
                                >
                                  <Badge variant="outline">
                                    <FileText aria-hidden="true" />
                                    {session.attachedPage.title}
                                  </Badge>
                                </Pressable>
                              ) : (
                                <Badge variant="outline">
                                  <FileText aria-hidden="true" />
                                  {session.attachedPage.title}
                                </Badge>
                              )
                            ) : null}
                          </div>
                        ) : null}
                      </Surface>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </Surface>
    </section>
  );
}
