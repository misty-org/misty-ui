import * as Haptics from "expo-haptics";
import { Plus, type LucideIcon } from "lucide-react-native";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { FlatList, ScrollView, View, type FlatListInstance, type ScrollViewInstance, type ViewInstance } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { Button } from "../controls/Button";
import { CheckMark } from "../controls/CheckMark";
import { HoldDrag, type HeldFinger } from "../controls/HoldDrag";
import { IconButton } from "../controls/IconButton";
import { Press } from "../controls/Press";
import type { RowActions } from "../controls/SwipeRow";
import { TaskStatusMark, type TaskStatus } from "../display/TaskMarks";
import { Text } from "../display/Text";
import { usePaneWidth } from "../layout/Pane";
import { cn } from "../lib/class_names";
import { isClosedTask, spokenTask, TaskFactLine, type TaskFactsShown } from "./TaskRow";

export type TaskBoardColumn<Item> = {
  id: string;
  title: string;
  /** Drawn as its heading's mark. */
  status?: TaskStatus;
  /** Can be more than the cards drawn. */
  count: number;
  items: readonly Item[];
  onAdd?: () => void;
  /** What its heading's button does instead of adding, such as archiving what is done. */
  action?: { label: string; icon: LucideIcon; onPress: () => void };
};

type Place = { column: string; before: string | null };
type Point = { x: number; y: number };

const gap = 10;
const side = 12;
/** How near an edge a held card has to be for what is under it to move along. */
const edge = 48;

/**
 * Tasks in columns side by side. A card that is held can be carried to another place or column: a
 * line shows where it will land, and columns come along at the edges. Held and let go again, it asks
 * what to do with it, so nothing needs a drag.
 */
export function TaskBoard<Item extends { id: string }>({
  label,
  columns,
  renderCard,
  onMove,
  onHold,
  sortedBy,
  room = 0,
}: {
  label: string;
  columns: readonly TaskBoardColumn<Item>[];
  renderCard: (item: Item) => ReactNode;
  /** Left out while cards can't be moved, such as while several are picked. */
  onMove?: (id: string, column: string, before: string | null) => void;
  /** A card was held and let go where it was. */
  onHold?: (id: string) => void;
  /** What it is sorted by when that isn't by hand, so a card has no place of its own in a column. */
  sortedBy?: string;
  /** What each column leaves free at its end. */
  room?: number;
}) {
  const width = Math.min(320, usePaneWidth() * 0.84);
  const [held, setHeld] = useState<string>();
  const [place, setPlace] = useState<Place>();
  const root = useRef<ViewInstance>(null);
  const strip = useRef<ScrollViewInstance>(null);
  const lists = useRef(new Map<string, FlatListInstance>());
  const cards = useRef(new Map<string, ViewInstance>());
  const frame = useRef({ x: 0, y: 0, width: 0, height: 0 });
  const across = useRef(0);
  const down = useRef(new Map<string, number>());
  const drag = useRef<{ id: string; from: Point; at: Point; moved: boolean; turned: number; place?: Place }>(undefined);
  const spots = useRef<{ column: string; cards: { id: string; middle: number }[] }>({ column: "", cards: [] });
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  const finger = useSharedValue<HeldFinger>({ x: 0, y: 0, absoluteX: 0, absoluteY: 0, translationX: 0, translationY: 0 });
  const gripX = useSharedValue(0);
  const gripY = useSharedValue(0);
  const originX = useSharedValue(0);
  const originY = useSharedValue(0);
  useEffect(() => () => clearInterval(timer.current), []);

  /** Reads where a column's cards are now. */
  const look = (column: TaskBoardColumn<Item>) => {
    const found: { id: string; middle: number }[] = [];
    spots.current = { column: column.id, cards: found };
    for (const { id } of column.items) {
      if (id === drag.current?.id) continue;
      cards.current.get(id)?.measureInWindow((_x, y, _width, height) => {
        found.push({ id, middle: y + height / 2 });
        found.sort((a, b) => a.middle - b.middle);
      });
    }
  };
  const locate = () => {
    const now = drag.current;
    if (!now?.moved) return;
    const at = Math.floor((now.at.x - frame.current.x + across.current - side) / (width + gap));
    const column = columns[Math.min(columns.length - 1, Math.max(0, at))];
    if (!column) return;
    if (spots.current.column !== column.id) look(column);
    const seen = spots.current.cards;
    const under = seen.find((card) => card.middle > now.at.y);
    // Past the last card that is drawn there can be others that aren't yet.
    const others = column.items.filter((item) => item.id !== now.id);
    const after = seen.at(-1);
    const before = sortedBy ? null : (under?.id ?? (after ? (others[others.findIndex((item) => item.id === after.id) + 1]?.id ?? null) : null));
    if (now.place?.column === column.id && now.place.before === before) return;
    now.place = { column: column.id, before };
    void Haptics.selectionAsync();
    setPlace(now.place);
  };
  /** Moves what is under a card held at an edge, so it can go further than the screen shows. */
  const follow = () => {
    const now = drag.current;
    if (!now?.moved) return;
    const { x, y, width: wide, height } = frame.current;
    const turn = now.at.x < x + edge ? -1 : now.at.x > x + wide - edge ? 1 : 0;
    if (!turn) now.turned = Date.now();
    else if (Date.now() - now.turned > 600) {
      now.turned = Date.now();
      const furthest = columns.length * (width + gap) - gap + 2 * side - wide;
      strip.current?.scrollTo({ x: Math.max(0, Math.min(furthest, across.current + turn * (width + gap))) });
    }
    const id = spots.current.column;
    const lean = now.at.y < y + 44 + edge ? -1 : now.at.y > y + height - room - edge ? 1 : 0;
    if (lean && id) {
      lists.current.get(id)?.scrollToOffset({ offset: Math.max(0, (down.current.get(id) ?? 0) + lean * 16), animated: false });
      const column = columns.find((item) => item.id === id);
      if (column) look(column);
    }
    locate();
  };
  const begin = (id: string, at: HeldFinger) => {
    const { absoluteX: x, absoluteY: y } = at;
    gripX.set(at.x);
    gripY.set(at.y);
    clearInterval(timer.current);
    drag.current = { id, from: { x, y }, at: { x, y }, moved: false, turned: Date.now() };
    spots.current = { column: "", cards: [] };
    root.current?.measureInWindow((left, top, wide, height) => {
      frame.current = { x: left, y: top, width: wide, height };
      originX.set(left);
      originY.set(top);
    });
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setHeld(id);
    if (onMove) timer.current = setInterval(follow, 40);
  };
  const carry = (x: number, y: number) => {
    const now = drag.current;
    if (!now) return;
    now.at = { x, y };
    now.moved ||= Math.hypot(x - now.from.x, y - now.from.y) > 10;
    if (onMove) locate();
  };
  const end = (id: string, kept: boolean) => {
    const now = drag.current;
    if (now?.id !== id) return;
    clearInterval(timer.current);
    drag.current = undefined;
    setHeld(undefined);
    setPlace(undefined);
    if (!kept) return;
    if (!now.moved) return onHold?.(id);
    if (!now.place) return;
    const from = columns.find((column) => column.items.some((item) => item.id === id));
    const next = from?.items[from.items.findIndex((item) => item.id === id) + 1]?.id ?? null;
    if (from?.id === now.place.column && (sortedBy || next === now.place.before)) return;
    onMove?.(id, now.place.column, now.place.before);
  };
  const ghost = useAnimatedStyle(() => ({
    transform: [{ translateX: finger.get().absoluteX - originX.get() - gripX.get() }, { translateY: finger.get().absoluteY - originY.get() - gripY.get() }, { scale: 1.02 }],
  }));
  const carried = held && place ? columns.flatMap((column) => column.items).find((item) => item.id === held) : undefined;

  const card = (item: Item) => {
    const { id } = item;
    return (
      <HoldDrag
        enabled={Boolean(onMove ?? onHold)}
        finger={finger}
        onStart={(at) => begin(id, at)}
        onCarry={(at) => carry(at.absoluteX, at.absoluteY)}
        onEnd={(kept) => end(id, kept)}
      >
        <View
          collapsable={false}
          ref={(view) => {
            if (view) cards.current.set(id, view);
            else cards.current.delete(id);
          }}
          className={cn("pt-1.5", held === id && "opacity-40")}
        >
          {place?.before === id ? <Landing /> : null}
          {renderCard(item)}
        </View>
      </HoldDrag>
    );
  };

  return (
    <View ref={root} collapsable={false} accessibilityLabel={label} className="flex-1">
      <ScrollView
        ref={strip}
        horizontal
        showsHorizontalScrollIndicator={false}
        scrollEnabled={!held}
        decelerationRate="fast"
        snapToInterval={width + gap}
        scrollEventThrottle={16}
        onScroll={(event) => {
          across.current = event.nativeEvent.contentOffset.x;
        }}
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: side, gap }}
      >
        {columns.map((column) => {
          const lands = place?.column === column.id;
          const button = column.action ?? (column.onAdd ? { label: "Add task", icon: Plus, onPress: column.onAdd } : undefined);
          return (
            <View key={column.id} accessibilityLabel={column.title} style={{ width }} className={cn("overflow-hidden rounded-t-xl", lands && sortedBy ? "bg-row-active" : "bg-row-hover")}>
              <View className="min-h-11 flex-row items-center gap-2 pr-1.5 pl-3">
                {column.status ? <TaskStatusMark status={column.status} bare /> : null}
                <Text oneLine weight="medium" accessibilityRole="header" accessibilityLabel={`${column.title}, ${column.count} ${column.count === 1 ? "task" : "tasks"}`} className="min-w-0 shrink">{column.title}</Text>
                <Text size="meta" tone="muted" className="flex-1 tabular-nums">{lands && sortedBy ? `Sorted by ${sortedBy}` : column.count}</Text>
                {button ? <IconButton label={`${button.label}, ${column.title}`} icon={button.icon} onPress={button.onPress} /> : null}
              </View>
              <FlatList
                ref={(list) => {
                  if (list) lists.current.set(column.id, list);
                  else lists.current.delete(column.id);
                }}
                data={column.items}
                keyExtractor={(item) => item.id}
                extraData={[held, place, renderCard]}
                renderItem={({ item }) => card(item)}
                scrollEnabled={!held}
                initialNumToRender={8}
                windowSize={7}
                scrollEventThrottle={16}
                onScroll={(event) => void down.current.set(column.id, event.nativeEvent.contentOffset.y)}
                showsVerticalScrollIndicator={false}
                className="flex-1"
                contentContainerStyle={{ paddingHorizontal: 8, paddingBottom: room }}
                ListFooterComponent={
                  <View className="min-h-12 pt-1.5">
                    {lands && !sortedBy && place.before === null ? <Landing /> : null}
                    {column.onAdd ? <Button variant="quiet" label="Add task" icon={Plus} className="self-start" onPress={column.onAdd} /> : null}
                  </View>
                }
              />
            </View>
          );
        })}
      </ScrollView>
      {carried ? (
        <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, top: 0, width: width - 16 }, ghost]}>
          {renderCard(carried)}
        </Animated.View>
      ) : null}
    </View>
  );
}

/** Where a carried card will land. */
const Landing = () => <View className="mb-1.5 h-0.5 rounded-full bg-cream-bright" />;

/** One task on a `TaskBoard`: its key and who has it, its title, then what else it has. */
export function TaskCard({ onPress, checked, accessibilityActions, onAccessibilityAction, ...facts }: TaskFactsShown & RowActions & { onPress: () => void; /** Given while several are picked: whether this one is. */ checked?: boolean }) {
  const { taskKey, hideKey, title, status, assignee } = facts;
  const closed = isClosedTask(status);
  const picking = checked !== undefined;
  return (
    <Press
      scrolls
      accessibilityRole={picking ? "checkbox" : "button"}
      accessibilityLabel={spokenTask(facts)}
      accessibilityState={{ checked }}
      accessibilityActions={accessibilityActions}
      onAccessibilityAction={onAccessibilityAction}
      wash="rounded-lg bg-row-active"
      className={cn("gap-1.5 rounded-lg border-[0.5px] px-3 py-2.5", checked ? "border-cream-muted bg-charcoal-hover" : "border-charcoal-border-strong bg-charcoal-card")}
      onPress={onPress}
    >
      {hideKey && !assignee && !picking ? null : (
        <View className="min-h-5 flex-row items-center gap-2">
          {picking ? <CheckMark checked={checked} /> : null}
          <Text oneLine size="caption" tone="muted" className="flex-1 tabular-nums">{hideKey ? "" : taskKey}</Text>
          {assignee}
        </View>
      )}
      <Text numberOfLines={3} weight="medium" tone={closed ? "muted" : "bright"}>{title}</Text>
      {closed ? null : <View className="flex-row flex-wrap items-center gap-x-2 gap-y-1"><TaskFactLine {...facts} hideKey /></View>}
    </Press>
  );
}
