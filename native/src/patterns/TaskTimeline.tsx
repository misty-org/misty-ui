import * as Haptics from "expo-haptics";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import { FlatList, View } from "react-native";
import Animated, { useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { addDays, dayDate, dayString, type DayString } from "../../../src/patterns/day_strings";
import { daysBetween } from "../../../src/patterns/tasks/schedule_lanes";
import { Button } from "../controls/Button";
import { ChoiceGroup } from "../controls/ChoiceGroup";
import { HoldDrag } from "../controls/HoldDrag";
import { IconButton } from "../controls/IconButton";
import { Press } from "../controls/Press";
import { TaskStatusMark } from "../display/TaskMarks";
import { Text } from "../display/Text";
import { cn } from "../lib/class_names";
import { hidden } from "../lib/hidden";
import type { ScheduledTask } from "./TaskCalendar";
import { isClosedTask } from "./TaskRow";

/** How many days are drawn at once. */
export const timelineSpan = 91;
type Zoom = "week" | "month" | "quarter";
const widths: Record<Zoom, number> = { week: 52, month: 26, quarter: 11 };
const rowHeight = 60;
/** How much of a bar's end is held to move only that end. */
const handle = 22;

type Grip = "move" | "start" | "end";
type Drag = { id: string; grip: Grip; start: DayString; end: DayString; days: number };

const shift = (day: DayString, days: number) => dayString(addDays(dayDate(day), days));
const short = (day: DayString) => dayDate(day).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const spanWords = (start: DayString, end: DayString) => (start === end ? short(start) : `${short(start)} – ${short(end)}`);

/**
 * Tasks over 91 days, each a bar from its start to its due date under its name, which stays in view
 * while the days scroll. A bar that is held can be carried to other days, or by one of its ends, and
 * held and let go again it asks what to do with it, so its dates can be set without a drag.
 */
export function TaskTimeline({
  from,
  onFromChange,
  onPickFrom,
  items,
  onOpen,
  onChange,
  onHold,
  picked,
  room = 0,
}: {
  /** The first day shown. */
  from: DayString;
  onFromChange: (day: DayString) => void;
  /** Asks for another first day. */
  onPickFrom: () => void;
  items: readonly ScheduledTask[];
  onOpen: (id: string) => void;
  /** A bar's new first and last day. Left out while tasks can't be moved. */
  onChange?: (id: string, start: DayString, end: DayString) => void;
  onHold?: (id: string) => void;
  /** Given while several are picked: which ones. */
  picked?: readonly string[];
  /** What the list leaves free at its end. */
  room?: number;
}) {
  const [zoom, setZoom] = useState<Zoom>("month");
  const [wide, setWide] = useState(0);
  /** The day at the left edge, once scrolling stops. */
  const [left, setLeft] = useState(0);
  const [drag, setDrag] = useState<Drag>();
  const held = useRef<Drag>(undefined);
  const strip = useAnimatedRef<Animated.ScrollView>();
  const across = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    across.set(event.contentOffset.x);
  });
  const stays = useAnimatedStyle(() => ({ transform: [{ translateX: across.get() }] }));
  const each = widths[zoom];
  const to = shift(from, timelineSpan - 1);
  const today = dayString(new Date());
  const now = today >= from && today <= to ? daysBetween(from, today) : -1;
  const days = useMemo(() => Array.from({ length: timelineSpan }, (_, at) => shift(from, at)), [from]);
  const sorted = useMemo(() => [...items].sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end)), [items]);
  const seen = wide / each;

  const show = (day: number, animated: boolean) => {
    const at = Math.min(Math.max(0, day), Math.max(0, timelineSpan - seen));
    setLeft(at);
    strip.current?.scrollTo({ x: at * each, animated });
  };
  const latest = useRef({ show, now, seen, left });
  useEffect(() => {
    latest.current = { show, now, seen, left };
  });
  // Another period starts where today is, or at its first day. Another zoom stays at the day it was at.
  const ready = wide > 0;
  useEffect(() => {
    const { show, now, seen } = latest.current;
    if (ready) show(now < 0 ? 0 : now - seen / 4, false);
  }, [from, ready]);
  useEffect(() => latest.current.show(latest.current.left, false), [zoom]);

  const begin = (item: ScheduledTask, x: number, width: number) => {
    const ends = width > handle * 2.5;
    held.current = { id: item.id, grip: ends && x < handle ? "start" : ends && x > width - handle ? "end" : "move", start: item.start, end: item.end, days: 0 };
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setDrag(held.current);
  };
  const carry = (item: ScheduledTask, moved: number) => {
    const last = held.current;
    const days = Math.round(moved / each);
    if (!last || !onChange || days === last.days) return;
    const start = last.grip === "end" ? item.start : shift(item.start, days);
    const end = last.grip === "start" ? item.end : shift(item.end, days);
    held.current = { ...last, days, start: last.grip === "start" && start > end ? end : start, end: last.grip === "end" && end < start ? start : end };
    void Haptics.selectionAsync();
    setDrag(held.current);
  };
  const end = (item: ScheduledTask, kept: boolean, moved: number) => {
    const last = held.current;
    if (last?.id !== item.id) return;
    held.current = undefined;
    setDrag(undefined);
    if (!kept) return;
    if (last.start !== item.start || last.end !== item.end) onChange?.(item.id, last.start, last.end);
    else if (Math.abs(moved) < 8) onHold?.(item.id);
  };

  const row = (item: ScheduledTask) => {
    const span = drag?.id === item.id ? drag : item;
    const first = daysBetween(from, span.start);
    const last = daysBetween(from, span.end);
    const inside = last >= 0 && first < timelineSpan;
    const start = Math.max(0, first);
    const width = (Math.min(timelineSpan - 1, last) - start + 1) * each;
    const away = last < left || first >= left + seen;
    const closed = isClosedTask(item.status);
    return (
      <View style={{ height: rowHeight }} className={cn("border-b-[0.5px] border-charcoal-border", picked?.includes(item.id) && "bg-row-active")}>
        <Animated.View pointerEvents="box-none" style={[{ width: wide }, stays]} className="flex-row items-center pr-2">
          <Press
            scrolls
            accessibilityRole={picked ? "checkbox" : "button"}
            accessibilityState={{ checked: picked?.includes(item.id) }}
            accessibilityLabel={`${item.title}, ${item.taskKey}, ${item.detail ?? spanWords(item.start, item.end)}`}
            accessibilityActions={onHold ? [{ name: "more", label: "More" }] : undefined}
            onAccessibilityAction={() => onHold?.(item.id)}
            wash="rounded-md bg-row-active"
            className="min-h-7 min-w-0 shrink flex-row items-center gap-1.5 rounded-md px-3"
            onPress={() => onOpen(item.id)}
            onLongPress={() => onHold?.(item.id)}
          >
            <TaskStatusMark status={item.status} bare />
            <Text oneLine maxFontSizeMultiplier={1.3} size="meta" weight="medium" tone={closed ? "muted" : "bright"} className="shrink">{item.title}</Text>
            <Text oneLine maxFontSizeMultiplier={1.3} size="caption" tone="muted" className="shrink-0 tabular-nums">{span === item ? item.taskKey : spanWords(span.start, span.end)}</Text>
          </Press>
          <View className="flex-1" pointerEvents="none" />
          {away && !drag ? <Button size="sm" variant="quiet" label="Show dates" accessibilityLabel={`Show dates of ${item.taskKey}`} onPress={() => (inside ? show(first - 2, true) : onFromChange(shift(item.start, -7)))} /> : null}
        </Animated.View>
        {inside ? (
          <HoldDrag onStart={(at) => begin(item, at.x, width)} onCarry={(at) => carry(item, at.translationX)} onEnd={(kept, at) => end(item, kept, at.translationX)}>
            <View collapsable={false} {...hidden()} style={{ position: "absolute", left: start * each, width, top: 28, height: 28 }} className="justify-center">
              <Press wash="rounded-md bg-control-active" className={cn("h-5 rounded-md border-[0.5px]", closed ? "border-transparent bg-row-active" : "border-charcoal-border-strong bg-charcoal-hover", drag?.id === item.id && "border-cream-muted bg-control-active")} onPress={() => onOpen(item.id)}>
                {width > handle * 2.5 && onChange ? (
                  <View className="flex-1 flex-row items-center justify-between px-1.5">
                    <View className="h-2.5 w-0.5 rounded-full bg-cream-muted" />
                    <View className="h-2.5 w-0.5 rounded-full bg-cream-muted" />
                  </View>
                ) : null}
              </Press>
            </View>
          </HoldDrag>
        ) : null}
      </View>
    );
  };

  return (
    <View className="flex-1">
      <View className="flex-row items-center gap-1 px-2">
        <Button variant="quiet" label={`${short(from)} – ${short(to)}`} accessibilityLabel={`${short(from)} – ${short(to)}, change the first day`} onPress={onPickFrom} />
        <View className="flex-1" />
        <IconButton label="Previous period" icon={ChevronLeft} onPress={() => onFromChange(shift(from, -timelineSpan))} />
        <Button variant="quiet" label="Today" onPress={() => (now < 0 ? onFromChange(shift(today, -14)) : show(now - seen / 4, true))} />
        <IconButton label="Next period" icon={ChevronRight} onPress={() => onFromChange(shift(from, timelineSpan))} />
      </View>
      <View className="px-3 pb-1">
        <ChoiceGroup label="Zoom" value={zoom} onChange={setZoom} options={[{ value: "week", label: "Week" }, { value: "month", label: "Month" }, { value: "quarter", label: "Quarter" }]} />
      </View>
      <View className="flex-1" onLayout={(event) => setWide(event.nativeEvent.layout.width)}>
        <Animated.ScrollView
          ref={strip}
          horizontal
          scrollEnabled={!drag}
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={onScroll}
          onScrollEndDrag={(event) => setLeft(event.nativeEvent.contentOffset.x / each)}
          onMomentumScrollEnd={(event) => setLeft(event.nativeEvent.contentOffset.x / each)}
          style={{ flex: 1 }}
          contentContainerStyle={{ width: timelineSpan * each }}
        >
          <View className="flex-1">
            <View pointerEvents="none" {...hidden()} className="absolute inset-0">
              {days.map((day, at) =>
                [0, 6].includes(dayDate(day).getDay()) ? <View key={day} style={{ left: at * each, width: each }} className="absolute inset-y-0 bg-row-hover" /> : null,
              )}
              {now < 0 ? null : <View style={{ left: (now + 0.5) * each }} className="absolute inset-y-0 w-px bg-cream-muted opacity-40" />}
            </View>
            <View {...hidden()} className="h-10 flex-row border-b-[0.5px] border-charcoal-border">
              {days.map((day, at) => {
                const date = dayDate(day);
                // Days are too narrow for a number each when a quarter is shown, so only Mondays have one.
                const named = zoom !== "quarter" || date.getDay() === 1 || day === today;
                return (
                  <View key={day} style={{ width: each }} className="items-center justify-end overflow-visible pb-1">
                    {date.getDate() === 1 || !at ? <Text allowFontScaling={false} size="micro" tone="muted" style={{ position: "absolute", top: 2, left: 4, width: 48 }}>{date.toLocaleDateString(undefined, { month: "short" })}</Text> : null}
                    {named ? (
                      <View style={{ width: 22 }} className={cn("h-5 items-center justify-center rounded-full", day === today && "bg-cream-bright")}>
                        <Text allowFontScaling={false} size="micro" weight={day === today ? "semibold" : "normal"} tone="muted" className={cn("tabular-nums", day === today && "text-charcoal-bg")}>{date.getDate()}</Text>
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
            <FlatList
              data={sorted}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => row(item)}
              extraData={[drag, left, wide, zoom, from, picked]}
              getItemLayout={(_, index) => ({ length: rowHeight, offset: rowHeight * index, index })}
              scrollEnabled={!drag}
              initialNumToRender={14}
              showsVerticalScrollIndicator={false}
              className="flex-1"
              contentContainerStyle={{ paddingBottom: room }}
            />
          </View>
        </Animated.ScrollView>
      </View>
    </View>
  );
}
