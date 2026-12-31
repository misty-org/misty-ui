import { GlassView, isLiquidGlassAvailable } from "expo-glass-effect";
import * as Haptics from "expo-haptics";
import type { LucideIcon } from "lucide-react-native";
import { useEffect, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Press } from "../controls/Press";
import { CountBubble } from "../display/CountBubble";
import { Icon } from "../icons/Icon";
import { cn } from "../lib/classNames";
import { springs } from "../lib/motion";

export type TabItem<Value extends string> = {
  value: Value;
  label: string;
  /** How many things wait there. */
  count?: number;
} & (
  | { icon: LucideIcon; face?: undefined }
  /** The person's own picture stands for their page. */
  | { icon?: undefined; face: ReactNode }
);

const height = 60;
/** Its edge around the tabs, so the fill of the open one keeps the bar's round ends. */
const inset = 5;
const glass = isLiquidGlassAvailable();

/** How far it floats over the screen's end: clear of the home indicator, and into the empty room around it. */
const useFloat = () => Math.max(useSafeAreaInsets().bottom - 10, 12);

/** The room a scrolling page leaves at its end so its last row clears the floating bar. */
export const useTabBarRoom = () => useFloat() + height + 20;

/** The app's places, as one round bar of glyphs floating over the page. The page scrolls on behind it, and the fill slides to the open one. */
export function TabBar<Value extends string>({
  items,
  value,
  onChange,
  onReselect,
}: {
  items: readonly TabItem<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  onReselect?: (value: Value) => void;
}) {
  const bottom = useFloat();
  const still = useReducedMotion();
  const [width, setWidth] = useState(0);
  const each = width / items.length;
  const picked = items.findIndex((item) => item.value === value);
  const at = useSharedValue(picked);
  useEffect(() => {
    at.set(still ? picked : withSpring(picked, springs.snappy));
  }, [at, picked, still]);
  const fill = useAnimatedStyle(() => ({ width: each, transform: [{ translateX: at.get() * each }] }));
  return (
    <View pointerEvents="box-none" style={{ bottom }} className="absolute inset-x-0 items-center px-5">
      <View style={{ height, padding: inset }} className="w-full max-w-105 rounded-full">
        {glass ? (
          <GlassView style={[StyleSheet.absoluteFill, { borderRadius: height / 2 }]} />
        ) : (
          <View className="absolute inset-0 rounded-full border-[1px] border-charcoal-border-strong bg-charcoal-card" />
        )}
        <View accessibilityRole="tablist" onLayout={(event) => setWidth(event.nativeEvent.layout.width)} className="flex-1 flex-row">
          <Animated.View pointerEvents="none" style={fill} className="absolute inset-y-0 left-0 rounded-full bg-row-active" />
          {items.map((item) => {
            const selected = item.value === value;
            return (
              <Press
                key={item.value}
                accessibilityRole="tab"
                accessibilityLabel={item.count ? `${item.label}, ${item.count} waiting` : item.label}
                accessibilityState={{ selected }}
                wash="rounded-full bg-row-active"
                className="flex-1 items-center justify-center rounded-full"
                onPress={() => {
                  if (selected) return onReselect?.(item.value);
                  void Haptics.selectionAsync();
                  onChange(item.value);
                }}
              >
                <View>
                  {item.icon ? (
                    <Icon icon={item.icon} size={25} strong={selected} color="cream-bright" />
                  ) : (
                    <View className={cn("rounded-full border-[2px] p-px", selected ? "border-cream-bright" : "border-transparent")}>{item.face}</View>
                  )}
                  <CountBubble count={item.count} className="-top-1.5 left-4" />
                </View>
              </Press>
            );
          })}
        </View>
      </View>
    </View>
  );
}
