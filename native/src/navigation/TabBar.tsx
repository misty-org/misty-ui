import * as Haptics from "expo-haptics";
import type { LucideIcon } from "lucide-react-native";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Press } from "../controls/Press";
import { Text } from "../display/Text";
import { Icon } from "../icons/Icon";
import { cn } from "../lib/class_names";

export type TabItem<Value extends string> = {
  value: Value;
  label: string;
  icon: LucideIcon;
  /** How many things wait there. */
  count?: number;
};

export type TabBarAction = { label: string; icon: LucideIcon; disabled?: boolean; onPress: () => void };

/** The room a scrolling page leaves at its end so its last row clears the floating bar. */
export function useTabBarRoom() {
  const { bottom } = useSafeAreaInsets();
  return Math.max(bottom, 9) + 49.5 + 18;
}

const surface = "h-11 rounded-full border-[0.5px] border-charcoal-border-strong bg-charcoal-card";

/**
 * The app's places, as a pill of glyphs floating over the page. `action` is the one thing a person
 * does most there. It floats on its own to the right, so it never reads as another place.
 */
export function TabBar<Value extends string>({
  items,
  value,
  onChange,
  onReselect,
  action,
}: {
  items: readonly TabItem<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  onReselect?: (value: Value) => void;
  action?: TabBarAction;
}) {
  const { bottom } = useSafeAreaInsets();
  return (
    <View
      pointerEvents="box-none"
      style={{ bottom: Math.max(bottom, 9) }}
      className={cn("absolute inset-x-0 flex-row gap-2 px-4", action ? "justify-between" : "justify-center")}
    >
      <View accessibilityRole="tablist" className={cn(surface, "w-60 shrink flex-row gap-1 p-1")}>
        {items.map((item) => {
          const selected = item.value === value;
          return (
            <Press
              key={item.value}
              accessibilityRole="tab"
              accessibilityLabel={item.count ? `${item.label}, ${item.count} waiting` : item.label}
              accessibilityState={{ selected }}
              wash="rounded-full bg-row-active"
              className={cn("flex-1 items-center justify-center rounded-full", selected && "bg-row-active")}
              onPress={() => {
                if (selected) return onReselect?.(item.value);
                void Haptics.selectionAsync();
                onChange(item.value);
              }}
            >
              <View>
                <Icon icon={item.icon} size={20} color={selected ? "cream-bright" : "cream-muted"} />
                {item.count ? (
                  <View className="absolute -top-1.5 left-3 h-4 min-w-4 items-center justify-center rounded-full bg-charcoal-active px-1">
                    <Text allowFontScaling={false} weight="semibold" className="text-[11px] leading-[14px] tabular-nums text-cream-bright">
                      {item.count > 99 ? "99+" : item.count}
                    </Text>
                  </View>
                ) : null}
              </View>
            </Press>
          );
        })}
      </View>
      {action ? (
        <Press
          disabled={action.disabled}
          accessibilityLabel={action.label}
          accessibilityState={{ disabled: action.disabled }}
          wash="rounded-full bg-row-active"
          className={cn(surface, "w-11 items-center justify-center")}
          onPress={action.onPress}
        >
          <Icon icon={action.icon} size={20} color={action.disabled ? "cream-muted" : "cream-bright"} />
        </Press>
      ) : null}
    </View>
  );
}
