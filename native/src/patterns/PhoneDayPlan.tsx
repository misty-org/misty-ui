import * as Haptics from "expo-haptics";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  TriangleAlert,
} from "lucide-react-native";
import { useMemo, type ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { addDays, dayDate, dayString, type DayString } from "../../../src/patterns/day_strings";
import {
  formatMinuteRange,
  formatShortDuration,
  shortfallDueItems,
  weekDaysFrom,
  type CalendarAttachedPage,
  type CalendarDueItem,
  type CalendarMutedEvent,
  type CalendarWorkSession,
} from "../../../src/patterns/calendar_plan_model";
import { Button } from "../controls/Button";
import { CheckMark } from "../controls/CheckMark";
import { IconButton } from "../controls/IconButton";
import { Press } from "../controls/Press";
import { Badge } from "../display/Badge";
import { Text } from "../display/Text";
import { EmptyState } from "../feedback/EmptyState";
import { BotIcon } from "../icons/BotIcon";
import { Icon } from "../icons/Icon";
import { RowGroup } from "../layout/RowGroup";
import { SectionHeading } from "../layout/SectionHeading";
import { cn } from "../lib/class_names";
import { useLargeText } from "../lib/large_text";

export interface PhoneDayPlanProps {
  /** First day of the 7-day strip shown at the top. */
  weekStart: DayString;
  /** Currently active day shown in the chronological list below. */
  selectedDay: DayString;
  /** Called when a day in the 7-day strip is tapped. */
  onSelectDay: (day: DayString) => void;
  /** Optional week navigation handler for previous/next week arrows. */
  onWeekChange?: (nextWeekStart: DayString) => void;
  /** What else can be done, before the week arrows. */
  actions?: ReactNode;
  /** Due items across the week (used for day dots, day due section, and shortfall callout). */
  dueItems: readonly CalendarDueItem[];
  /** Muted calendar events across the week. */
  events?: readonly CalendarMutedEvent[];
  /** Checkable owner and Bot work sessions across the week. */
  sessions: readonly CalendarWorkSession[];
  /** Override for today's date highlight; defaults to today. */
  today?: DayString;
  onOpenDueItem?: (item: CalendarDueItem) => void;
  onOpenEvent?: (event: CalendarMutedEvent) => void;
  onSelectSession?: (session: CalendarWorkSession) => void;
  /** Called when the Done control or checkbox toggles completion. */
  onToggleSessionComplete?: (sessionId: string, completed: boolean) => void;
  /** Called when the Move trigger on a work session is pressed. */
  onMoveSession?: (session: CalendarWorkSession) => void;
  onOpenAttachedPage?: (page: CalendarAttachedPage, session: CalendarWorkSession) => void;
}

type TimelineEntry =
  | { kind: "event"; startMinute: number; event: CalendarMutedEvent }
  | { kind: "session"; startMinute: number; session: CalendarWorkSession };

/**
 * Compact 7-day strip paired with a single-day chronological list of due items, muted calendar
 * events, and checkable work sessions with shortfall callouts, moved-session badges, and Move
 * and Done triggers.
 */
export function PhoneDayPlan({
  weekStart,
  selectedDay,
  onSelectDay,
  onWeekChange,
  actions,
  dueItems,
  events = [],
  sessions,
  today: givenToday,
  onOpenDueItem,
  onOpenEvent,
  onSelectSession,
  onToggleSessionComplete,
  onMoveSession,
  onOpenAttachedPage,
}: PhoneDayPlanProps) {
  const large = useLargeText();
  const today = givenToday ?? dayString(new Date());
  const days = useMemo(() => weekDaysFrom(weekStart), [weekStart]);
  const shortfalls = useMemo(() => shortfallDueItems(dueItems), [dueItems]);

  const dayDueItems = useMemo(
    () => dueItems.filter((item) => item.dueDay === selectedDay),
    [dueItems, selectedDay],
  );

  const timeline = useMemo<readonly TimelineEntry[]>(() => {
    const entries: TimelineEntry[] = [
      ...events
        .filter((event) => event.day === selectedDay)
        .map((event) => ({ kind: "event" as const, startMinute: event.startMinute, event })),
      ...sessions
        .filter((session) => session.day === selectedDay)
        .map((session) => ({ kind: "session" as const, startMinute: session.startMinute, session })),
    ];
    return entries.sort((a, b) => a.startMinute - b.startMinute);
  }, [events, sessions, selectedDay]);

  const selectedDate = dayDate(selectedDay);
  const headingDate = selectedDate.toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  return (
    <View className="flex-1 bg-charcoal-bg">
      <View className="gap-2 border-b-[0.5px] border-charcoal-border px-3 py-2.5">
        <View className="min-h-10 flex-row items-center justify-between gap-2">
          <Text size="page" weight="semibold" tone="bright" accessibilityRole="header" className="min-w-0 flex-1">
            {headingDate}
          </Text>
          <View className="flex-row items-center gap-1">
            {actions}
            {onWeekChange ? (
              <>
                <IconButton
                  label="Previous week"
                  icon={ChevronLeft}
                  onPress={() => onWeekChange(dayString(addDays(dayDate(weekStart), -7)))}
                />
                <IconButton
                  label="Next week"
                  icon={ChevronRight}
                  onPress={() => onWeekChange(dayString(addDays(dayDate(weekStart), 7)))}
                />
              </>
            ) : null}
          </View>
        </View>

        <View accessibilityRole="tablist" className="flex-row items-center gap-1">
          {days.map((day) => {
            const date = dayDate(day);
            const selected = day === selectedDay;
            const isToday = day === today;
            const hasShortfall = dueItems.some(
              (item) => item.dueDay === day && item.shortfall && !item.completed,
            );
            const hasActivity =
              dueItems.some((item) => item.dueDay === day) ||
              sessions.some((session) => session.day === day);
            const spoken = date.toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
            });

            return (
              <Press
                key={day}
                accessibilityRole="tab"
                accessibilityLabel={hasShortfall ? `${spoken}, shortfall` : spoken}
                accessibilityState={{ selected }}
                wash="rounded-lg bg-control-active"
                className={cn(
                  "min-h-12 flex-1 items-center justify-center gap-0.5 rounded-lg py-1",
                  selected && "bg-cream-bright",
                )}
                onPress={() => {
                  void Haptics.selectionAsync();
                  onSelectDay(day);
                }}
              >
                <Text
                  size="micro"
                  tone={selected ? null : isToday ? "bright" : "muted"}
                  className={cn(selected && "text-charcoal-bg")}
                >
                  {date.toLocaleDateString(undefined, { weekday: "narrow" })}
                </Text>
                <Text
                  weight={selected || isToday ? "semibold" : "normal"}
                  tone={selected ? null : isToday ? "bright" : "default"}
                  className={cn("tabular-nums", selected && "text-charcoal-bg")}
                >
                  {date.getDate()}
                </Text>
                <View
                  className={cn(
                    "size-1.5 rounded-full",
                    hasShortfall
                      ? "bg-state-waiting"
                      : hasActivity
                        ? selected
                          ? "bg-charcoal-bg"
                          : "bg-cream-muted"
                        : "bg-transparent",
                  )}
                />
              </Press>
            );
          })}
        </View>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="gap-3 py-3">
        {shortfalls.length > 0 ? (
          <View className="mx-3 gap-2 rounded-xl border-[0.5px] border-state-waiting bg-composer p-3">
            <View className="flex-row items-center gap-2">
              <Icon icon={TriangleAlert} color="state-waiting" />
              <Text weight="semibold" tone="bright" accessibilityRole="header" className="min-w-0 flex-1">
                What won't fit
              </Text>
              <Badge label={String(shortfalls.length)} tone="amber" />
            </View>
            {shortfalls.map((item) => (
              <Press
                key={item.id}
                scrolls
                disabled={!onOpenDueItem}
                accessibilityLabel={`${item.title}, shortfall`}
                wash="rounded-lg bg-row-active"
                className="min-h-11 flex-row items-center justify-between gap-2 rounded-lg bg-row-hover px-2.5 py-2"
                onPress={() => onOpenDueItem?.(item)}
              >
                <View className="min-w-0 flex-1 gap-0.5">
                  <Text tone="bright" weight="medium">
                    {item.title}
                  </Text>
                  {item.shortfallReason ? (
                    <Text size="caption" tone="muted">
                      {item.shortfallReason}
                    </Text>
                  ) : null}
                </View>
                <Badge
                  label={
                    item.shortfallMinutes
                      ? `${formatShortDuration(item.shortfallMinutes)} short`
                      : "No free time"
                  }
                  tone="amber"
                />
              </Press>
            ))}
          </View>
        ) : null}

        {dayDueItems.length > 0 ? (
          <View className="gap-1">
            <SectionHeading title="Due" count={dayDueItems.length} />
            <RowGroup>
              {dayDueItems.map((item) => {
                const hasShortfall = Boolean(item.shortfall && !item.completed);
                return (
                  <Press
                    key={item.id}
                    scrolls
                    disabled={!onOpenDueItem}
                    accessibilityLabel={[
                      item.title,
                      item.dueTimeLabel && `due at ${item.dueTimeLabel}`,
                      hasShortfall && "shortfall",
                    ]
                      .filter(Boolean)
                      .join(", ")}
                    wash="rounded-lg bg-row-active"
                    className="min-h-11 flex-row items-center gap-3 rounded-lg px-2.5 py-2"
                    onPress={() => onOpenDueItem?.(item)}
                  >
                    <View className="min-w-0 flex-1 gap-1">
                      <Text
                        tone={item.completed ? "muted" : "bright"}
                        weight="medium"
                        className={cn(item.completed && "line-through")}
                      >
                        {item.title}
                      </Text>
                      <View className="flex-row flex-wrap items-center gap-1.5">
                        {item.dueTimeLabel ? (
                          <Text size="caption" tone="muted" className="tabular-nums">
                            {item.dueTimeLabel}
                          </Text>
                        ) : null}
                        {item.linkLabel ? (
                          <Text size="caption" tone="muted">
                            {item.linkLabel}
                          </Text>
                        ) : null}
                        {hasShortfall ? <Badge label="Shortfall" tone="amber" /> : null}
                      </View>
                    </View>
                    {onOpenDueItem || item.href ? (
                      <Icon icon={ExternalLink} size="detail" color="cream-muted" />
                    ) : null}
                  </Press>
                );
              })}
            </RowGroup>
          </View>
        ) : null}

        <View className="gap-1">
          <SectionHeading title="Schedule" count={timeline.length} />
          {timeline.length === 0 ? (
            <EmptyState title="Nothing scheduled" line="No events or work sessions on this day." />
          ) : (
            <View className="gap-2 px-3">
              {timeline.map((entry) => {
                if (entry.kind === "event") {
                  const { event } = entry;
                  return (
                    <Press
                      key={`event-${event.id}`}
                      scrolls
                      disabled={!onOpenEvent}
                      accessibilityLabel={`${event.title}, ${formatMinuteRange(event.startMinute, event.endMinute)}`}
                      wash="rounded-xl bg-row-active"
                      className="min-h-11 gap-0.5 rounded-xl border-[0.5px] border-charcoal-border bg-row-hover px-3 py-2.5"
                      onPress={() => onOpenEvent?.(event)}
                    >
                      <Text tone="muted">{event.title}</Text>
                      <Text size="caption" tone="muted" className="tabular-nums">
                        {event.calendarName
                          ? `${formatMinuteRange(event.startMinute, event.endMinute)}, ${event.calendarName}`
                          : formatMinuteRange(event.startMinute, event.endMinute)}
                      </Text>
                    </Press>
                  );
                }

                const { session } = entry;
                const completed = Boolean(session.completed);
                return (
                  <View
                    key={`session-${session.id}`}
                    className={cn(
                      "gap-2.5 rounded-xl border-[0.5px] border-charcoal-border-strong bg-composer p-3",
                      completed && "opacity-65",
                    )}
                  >
                    <View className="flex-row items-start gap-2.5">
                      <Press
                        accessibilityRole="checkbox"
                        accessibilityLabel={`Mark ${session.title} complete`}
                        accessibilityState={{ checked: completed }}
                        hitSlop={9}
                        wash="rounded-md bg-control-active"
                        className="min-h-10 min-w-10 items-center justify-center rounded-md"
                        onPress={() => {
                          void Haptics.selectionAsync();
                          onToggleSessionComplete?.(session.id, !completed);
                        }}
                      >
                        <CheckMark checked={completed} />
                      </Press>

                      <Press
                        scrolls
                        disabled={!onSelectSession}
                        accessibilityLabel={`${session.title}, ${formatMinuteRange(session.startMinute, session.endMinute)}`}
                        wash="rounded-lg bg-row-active"
                        className="min-h-10 min-w-0 flex-1 gap-1 rounded-lg px-1 py-0.5"
                        onPress={() => onSelectSession?.(session)}
                      >
                        <View className="flex-row items-center gap-1.5">
                          {session.actor === "bot" ? (
                            <BotIcon
                              size={18}
                              variant={session.botVariant}
                              seed={session.botSeed ?? session.botName ?? session.id}
                            />
                          ) : null}
                          <Text
                            oneLine={!large}
                            weight="medium"
                            tone={completed ? "muted" : "bright"}
                            className={cn("min-w-0 flex-1", completed && "line-through")}
                          >
                            {session.title}
                          </Text>
                        </View>
                        <Text size="caption" tone="muted" className="tabular-nums">
                          {session.actor === "bot" && session.botName
                            ? `${session.botName}, ${formatMinuteRange(session.startMinute, session.endMinute)}`
                            : formatMinuteRange(session.startMinute, session.endMinute)}
                        </Text>
                      </Press>
                    </View>

                    {session.movedNote || session.attachedPage ? (
                      <View className="flex-row flex-wrap items-center gap-1.5 pl-1">
                        {session.movedNote ? (
                          <Badge label={session.movedNote} tone="amber" />
                        ) : null}
                        {session.attachedPage ? (
                          <Press
                            disabled={!onOpenAttachedPage}
                            accessibilityLabel={`Open ${session.attachedPage.title}`}
                            hitSlop={6}
                            wash="rounded-md bg-control-active"
                            onPress={() =>
                              onOpenAttachedPage?.(session.attachedPage!, session)
                            }
                          >
                            <Badge
                              label={session.attachedPage.title}
                              mark={<Icon icon={FileText} size="detail" color="cream-muted" />}
                            />
                          </Press>
                        ) : null}
                      </View>
                    ) : null}

                    {onMoveSession || onToggleSessionComplete ? (
                      <View className="flex-row flex-wrap items-center justify-end gap-2 pt-1">
                        {onMoveSession ? (
                          <Button
                            size="md"
                            variant="secondary"
                            label="Move"
                            onPress={() => onMoveSession(session)}
                          />
                        ) : null}
                        {onToggleSessionComplete ? (
                          <Button
                            size="md"
                            variant={completed ? "quiet" : "primary"}
                            label={completed ? "Undo" : "Done"}
                            onPress={() => {
                              void Haptics.selectionAsync();
                              onToggleSessionComplete(session.id, !completed);
                            }}
                          />
                        ) : null}
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
