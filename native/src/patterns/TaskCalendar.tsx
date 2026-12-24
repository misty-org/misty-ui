import * as Haptics from "expo-haptics";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react-native";
import { useRef, useState, type ReactElement, type ReactNode } from "react";
import { FlatList, useWindowDimensions, View } from "react-native";
import { addDays, addMonths, dayDate, dayString, type DayString, type WeekStart } from "../../../src/patterns/day_strings";
import { daysBetween, monthWeeks, placeWeek } from "../../../src/patterns/tasks/schedule_lanes";
import { Button } from "../controls/Button";
import { HoldDrag } from "../controls/HoldDrag";
import { IconButton } from "../controls/IconButton";
import { Press } from "../controls/Press";
import type { TaskStatus } from "../display/TaskMarks";
import { Text } from "../display/Text";
import { cn } from "../lib/class_names";
import { hidden } from "../lib/hidden";
import { SectionHeading } from "../layout/SectionHeading";
import { isClosedTask } from "./TaskRow";

/** One task on a `TaskCalendar` or a `TaskTimeline`: from `start` to `end`, both days, inclusive. */
export type ScheduledTask = {
  id: string;
  taskKey: string;
  title: string;
  status: TaskStatus;
  start: DayString;
  end: DayString;
  /** Its subtasks' titles when they have no bars of their own. A task with them can't be dragged. */
  children?: readonly string[];
  /** Its days and who has it, in words. */
  detail?: string;
};

type Drag = { id: string; from: DayString; days: number; moved: boolean };

/**
 * A month of tasks as bars across its days. A press on a day lists its tasks under the month. A bar
 * that is held can be carried to another day, and held and let go again it asks what to do with it,
 * so its dates can be set without a drag.
 */
export function TaskCalendar({
  header,
  month,
  onMonthChange,
  day,
  onDayChange,
  items,
  weekStart = 1,
  lanes = 3,
  wrap,
  renderTask,
  onMove,
  onHold,
  onAddDay,
  room = 0,
}: {
  /** What scrolls away over the month. */
  header?: ReactElement;
  /** The month shown, as any day in it. */
  month: DayString;
  onMonthChange: (month: DayString) => void;
  /** The day whose tasks are listed. */
  day: DayString;
  onDayChange: (day: DayString) => void;
  items: readonly ScheduledTask[];
  weekStart?: WeekStart;
  /** How many tasks a day draws before it says how many more there are. */
  lanes?: number;
  /** Gives titles a second line. */
  wrap?: boolean;
  renderTask: (id: string) => ReactNode;
  /** Left out while tasks can't be moved, such as while several are picked. */
  onMove?: (id: string, days: number) => void;
  onHold?: (id: string) => void;
  onAddDay: (day: DayString) => void;
  /** What the list leaves free at its end. */
  room?: number;
}) {
  const large = Math.min(1.3, Math.max(1, useWindowDimensions().fontScale));
  const [wide, setWide] = useState(0);
  const [drag, setDrag] = useState<Drag>();
  const held = useRef<Drag>(undefined);
  const each = wide / 7;
  const top = 26 * large;
  const lane = (wrap ? 34 : 19) * large;
  const today = dayString(new Date());
  const shown = dayDate(month);
  const first = new Date(shown.getFullYear(), shown.getMonth(), 1);
  const starts = monthWeeks(month, weekStart);
  let tall = 0;
  const weeks = starts.map((start) => {
    const placed = placeWeek(items, start);
    const drawn = placed.filter((item) => item.lane < lanes);
    const more = [0, 1, 2, 3, 4, 5, 6].map((at) => placed.filter((item) => item.lane >= lanes && item.from <= at && item.to >= at).length);
    const used = drawn.reduce((most, item) => Math.max(most, item.lane + 1), 0);
    const height = Math.max(52 * large, top + used * lane + (more.some(Boolean) ? 16 * large : 0) + 4);
    const week = { start, drawn, more, used, height, y: tall };
    tall += height;
    return week;
  });
  const monthStart = starts[0]!;
  const listed = items.filter((item) => item.start <= day && item.end >= day);
  const carried = drag?.moved ? items.find((item) => item.id === drag.id) : undefined;
  const target = carried && drag ? { start: shift(carried.start, drag.days), end: shift(carried.end, drag.days) } : undefined;

  const dayAt = (x: number, y: number) => {
    const row = Math.max(0, weeks.findLastIndex((week) => y >= week.y));
    const at = Math.min(6, Math.max(0, Math.floor(x / each)));
    return shift(monthStart, row * 7 + at);
  };
  const begin = (x: number, y: number) => {
    const week = weeks.findLast((item) => y >= item.y);
    const under = week?.drawn.find((item) => item.lane === Math.floor((y - week.y - top) / lane) && x >= item.from * each && x < (item.to + 1) * each);
    held.current = under && { id: under.item.id, from: dayAt(x, y), days: 0, moved: false };
    if (!under) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setDrag(held.current);
  };
  const carry = (x: number, y: number) => {
    const now = held.current;
    if (!now || !onMove || items.find((item) => item.id === now.id)?.children?.length) return;
    const days = daysBetween(now.from, dayAt(x, y));
    if (days === now.days) return;
    held.current = { ...now, days, moved: true };
    void Haptics.selectionAsync();
    setDrag(held.current);
  };
  const end = (kept: boolean) => {
    const now = held.current;
    held.current = undefined;
    setDrag(undefined);
    if (!now || !kept) return;
    if (!now.moved) onHold?.(now.id);
    else if (now.days) onMove?.(now.id, now.days);
  };
  return (
    <FlatList
      data={listed}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <>{renderTask(item.id)}</>}
      extraData={renderTask}
      scrollEnabled={!drag}
      keyboardShouldPersistTaps="handled"
      className="flex-1"
      contentContainerStyle={{ paddingBottom: room }}
      ListHeaderComponent={
        <>
          {header}
          <View className="flex-row items-center gap-1 pr-2 pb-1 pl-4">
            <Text oneLine tone="bright" weight="medium" accessibilityLiveRegion="polite" className="flex-1">
              {shown.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
            </Text>
            <IconButton label="Previous month" icon={ChevronLeft} onPress={() => onMonthChange(dayString(addMonths(first, -1)))} />
            <Button
              variant="quiet"
              label="Today"
              onPress={() => {
                onMonthChange(today);
                onDayChange(today);
              }}
            />
            <IconButton label="Next month" icon={ChevronRight} onPress={() => onMonthChange(dayString(addMonths(first, 1)))} />
          </View>
          <View {...hidden()} className="flex-row border-b-[0.5px] border-charcoal-border pb-1">
            {[0, 1, 2, 3, 4, 5, 6].map((at) => (
              <Text key={at} oneLine size="caption" tone="muted" className="flex-1 text-center">{dayDate(shift(monthStart, at)).toLocaleDateString(undefined, { weekday: "short" })}</Text>
            ))}
          </View>
          <HoldDrag onStart={(at) => begin(at.x, at.y)} onCarry={(at) => carry(at.x, at.y)} onEnd={end}>
            <View collapsable={false} onLayout={(event) => setWide(event.nativeEvent.layout.width)}>
              {weeks.map((week) => (
                <View key={week.start} style={{ height: week.height }} className="border-b-[0.5px] border-charcoal-border">
                  <View className="absolute inset-0 flex-row">
                    {week.more.map((more, at) => {
                      const date = shift(week.start, at);
                      const count = items.filter((item) => item.start <= date && item.end >= date).length;
                      const lands = Boolean(target && target.start <= date && target.end >= date);
                      return (
                        <Press
                          key={date}
                          scrolls
                          accessibilityLabel={`${longDay(date)}, ${count} ${count === 1 ? "task" : "tasks"}`}
                          accessibilityState={{ selected: date === day }}
                          accessibilityActions={[{ name: "add", label: "Add task" }]}
                          onAccessibilityAction={() => onAddDay(date)}
                          wash="bg-row-active"
                          className={cn("flex-1 items-center pt-0.5", date === day && "bg-row-hover", lands && "bg-control-active")}
                          onPress={() => {
                            void Haptics.selectionAsync();
                            onDayChange(date);
                          }}
                        >
                          <View className={cn("h-5 min-w-5 items-center justify-center rounded-full px-1", date === today && "bg-cream-bright")}>
                            <Text
                              maxFontSizeMultiplier={1.3}
                              size="caption"
                              weight={date === today ? "semibold" : "normal"}
                              tone={dayDate(date).getMonth() === shown.getMonth() ? "default" : "muted"}
                              className={cn("tabular-nums", date === today && "text-charcoal-bg")}
                            >
                              {dayDate(date).getDate()}
                            </Text>
                          </View>
                          {more ? <Text oneLine maxFontSizeMultiplier={1.3} size="micro" tone="muted" className="absolute inset-x-0 text-center" style={{ top: top + week.used * lane }}>{`+${more}`}</Text> : null}
                        </Press>
                      );
                    })}
                  </View>
                  {week.drawn.map(({ item, from, to, lane: at }) => (
                    <View
                      key={item.id}
                      pointerEvents="none"
                      {...hidden()}
                      style={{ left: from * each + 1, width: (to - from + 1) * each - 2, top: top + at * lane, height: lane - 2 }}
                      className={cn("absolute justify-center overflow-hidden rounded-sm border-[0.5px] px-1", isClosedTask(item.status) ? "border-transparent bg-row-active" : "border-charcoal-border-strong bg-charcoal-hover", drag?.id === item.id && "opacity-40")}
                    >
                      <Text maxFontSizeMultiplier={1.3} numberOfLines={wrap ? 2 : 1} ellipsizeMode="clip" size="micro" tone={isClosedTask(item.status) ? "muted" : "bright"}>
                        {item.children?.length ? `${item.title} (${item.children.join(", ")})` : item.title}
                      </Text>
                    </View>
                  ))}
                </View>
              ))}
            </View>
          </HoldDrag>
          <SectionHeading title={longDay(day)} count={listed.length || undefined} end={<IconButton label={`Add task, ${longDay(day)}`} icon={Plus} onPress={() => onAddDay(day)} />} />
        </>
      }
      ListEmptyComponent={<Text tone="muted" className="px-4 py-2">Nothing on this day</Text>}
    />
  );
}

const shift = (day: DayString, days: number) => dayString(addDays(dayDate(day), days));
const longDay = (day: DayString) => dayDate(day).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
