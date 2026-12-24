import { X } from "lucide-react-native";
import { useEffect, useRef } from "react";
import { ScrollView, View, type ScrollViewInstance } from "react-native";
import { IconButton } from "../controls/IconButton";
import { Press } from "../controls/Press";
import { FileKindMark, type FileKind } from "../display/FileKindMark";
import { Text } from "../display/Text";
import { cn } from "../lib/class_names";

export type OpenTab = {
  id: string;
  label: string;
  kind: FileKind;
  /** Another open file has the same name, so its folder tells them apart. */
  folder?: string;
  /** It has changes that aren't saved. */
  unsaved?: boolean;
};

/** The files that are open, in a strip that scrolls sideways. The shown one can be closed from it. */
export function OpenTabs({
  tabs,
  value,
  onChange,
  onClose,
  onLongPress,
}: {
  tabs: readonly OpenTab[];
  value?: string;
  onChange: (id: string) => void;
  onClose: (id: string) => void;
  onLongPress?: (id: string) => void;
}) {
  const scroller = useRef<ScrollViewInstance>(null);
  const places = useRef(new Map<string, number>());
  useEffect(() => {
    const x = value === undefined ? undefined : places.current.get(value);
    if (x !== undefined) scroller.current?.scrollTo({ x: Math.max(0, x - 48) });
  }, [value]);
  return (
    <View className="border-b-[0.5px] border-charcoal-border">
      <ScrollView ref={scroller} horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always" accessibilityRole="tablist" contentContainerClassName="gap-1 px-2 py-1">
        {tabs.map((tab) => {
          const selected = tab.id === value;
          return (
            <View
              key={tab.id}
              onLayout={({ nativeEvent: { layout } }) => {
                const first = !places.current.has(tab.id);
                places.current.set(tab.id, layout.x);
                if (first && selected) scroller.current?.scrollTo({ x: Math.max(0, layout.x - 48), animated: false });
              }}
              className={cn("flex-row items-center rounded-lg", selected && "bg-row-active")}
            >
              <Press
                scrolls
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                accessibilityLabel={[tab.label, tab.folder && `in ${tab.folder}`, tab.unsaved && "not saved"].filter(Boolean).join(", ")}
                accessibilityActions={[{ name: "close", label: "Close" }]}
                onAccessibilityAction={({ nativeEvent }) => nativeEvent.actionName === "close" && onClose(tab.id)}
                wash="rounded-lg bg-row-active"
                className={cn("min-h-9 max-w-52 flex-row items-center gap-1.5 rounded-lg pl-2", selected ? "pr-1" : "pr-2.5")}
                onPress={() => onChange(tab.id)}
                onLongPress={onLongPress && (() => onLongPress(tab.id))}
              >
                <FileKindMark bare kind={tab.kind} />
                <Text oneLine size="meta" weight={selected ? "medium" : undefined} tone={selected ? "bright" : "muted"} className="shrink">{tab.label}</Text>
                {tab.folder ? <Text oneLine size="caption" tone="muted" className="shrink">{tab.folder}</Text> : null}
                {tab.unsaved ? <View className="size-1.5 rounded-full bg-cream-bright" /> : null}
              </Press>
              {selected ? <IconButton label={`Close ${tab.label}`} icon={X} onPress={() => onClose(tab.id)} /> : null}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}
