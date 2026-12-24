import type { LucideIcon } from "lucide-react-native";
import { Plus } from "lucide-react-native";
import { useEffect, useRef } from "react";
import { ScrollView, View, type ScrollViewInstance } from "react-native";
import { IconButton } from "../controls/IconButton";
import { Press } from "../controls/Press";
import { Text } from "../display/Text";
import { Icon } from "../icons/Icon";
import { cn } from "../lib/class_names";

export type ViewTab = { id: string; label: string; icon: LucideIcon };

/** The ways one list can be looked at, in a strip that scrolls sideways. A press on the open one, or a long press, asks what to do with it. */
export function ViewTabs({
  label,
  tabs,
  value,
  onChange,
  onOptions,
  onAdd,
}: {
  /** What they are views of, for VoiceOver. */
  label: string;
  tabs: readonly ViewTab[];
  value: string;
  onChange: (id: string) => void;
  onOptions: (id: string) => void;
  onAdd: () => void;
}) {
  const scroller = useRef<ScrollViewInstance>(null);
  const places = useRef(new Map<string, number>());
  useEffect(() => {
    const x = places.current.get(value);
    if (x !== undefined) scroller.current?.scrollTo({ x: Math.max(0, x - 48) });
  }, [value]);
  return (
    <ScrollView
      ref={scroller}
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="tablist"
      accessibilityLabel={label}
      style={{ flexGrow: 0 }}
      contentContainerClassName="items-center gap-1 px-2.5 py-1"
    >
      {tabs.map((tab) => {
        const selected = tab.id === value;
        return (
          <View
            key={tab.id}
            onLayout={({ nativeEvent: { layout } }) => {
              const first = !places.current.has(tab.id);
              places.current.set(tab.id, layout.x);
              // One that was just made is brought into view once it is drawn.
              if (first && selected) scroller.current?.scrollTo({ x: Math.max(0, layout.x - 48) });
            }}
          >
            <Press
              scrolls
              hitSlop={{ top: 4, bottom: 4 }}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              accessibilityLabel={tab.label}
              accessibilityActions={[{ name: "options", label: "View options" }]}
              onAccessibilityAction={() => onOptions(tab.id)}
              wash="rounded-lg bg-row-active"
              className={cn("min-h-9 max-w-52 flex-row items-center gap-1.5 rounded-lg px-2.5", selected && "bg-row-active")}
              onPress={() => (selected ? onOptions(tab.id) : onChange(tab.id))}
              onLongPress={() => onOptions(tab.id)}
            >
              <Icon icon={tab.icon} size="detail" color={selected ? "cream-bright" : "cream-muted"} />
              <Text oneLine size="meta" weight="medium" tone={selected ? "bright" : "muted"} className="shrink">{tab.label}</Text>
            </Press>
          </View>
        );
      })}
      <IconButton label="New view" icon={Plus} onPress={onAdd} />
    </ScrollView>
  );
}
