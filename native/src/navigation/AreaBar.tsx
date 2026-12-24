import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Press } from "../controls/Press";
import { Text } from "../display/Text";
import { Icon } from "../icons/Icon";
import { cn } from "../lib/class_names";
import type { TabItem } from "./TabBar";

/** The areas of one page, such as an editor's files, search and terminal. It is docked under them, where a thumb reaches. */
export function AreaBar<Value extends string>({
  items,
  value,
  onChange,
}: {
  items: readonly TabItem<Value>[];
  value: Value;
  onChange: (value: Value) => void;
}) {
  const { bottom } = useSafeAreaInsets();
  return (
    <View accessibilityRole="tablist" style={{ paddingBottom: Math.max(bottom - 9, 4) }} className="flex-row gap-1 border-t-[0.5px] border-charcoal-border bg-charcoal-bg px-2 pt-1">
      {items.map((item) => {
        const selected = item.value === value;
        return (
          <Press
            key={item.value}
            accessibilityRole="tab"
            accessibilityLabel={item.count ? `${item.label}, ${item.count}` : item.label}
            accessibilityState={{ selected }}
            wash="rounded-lg bg-row-active"
            className={cn("min-h-11 flex-1 items-center justify-center gap-0.5 rounded-lg", selected && "bg-row-active")}
            onPress={() => onChange(item.value)}
          >
            <View>
              <Icon icon={item.icon} size={20} color={selected ? "cream-bright" : "cream-muted"} />
              {item.count ? (
                <View className="absolute -top-1.5 left-3 h-4 min-w-4 items-center justify-center rounded-full bg-charcoal-active px-1">
                  <Text allowFontScaling={false} weight="semibold" className="text-[11px] leading-[14px] tabular-nums text-cream-bright">{item.count > 99 ? "99+" : item.count}</Text>
                </View>
              ) : null}
            </View>
          </Press>
        );
      })}
    </View>
  );
}
