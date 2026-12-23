import * as Haptics from "expo-haptics";
import { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from "react-native-reanimated";
import { CountMark } from "../display/CountMark";
import { Text } from "../display/Text";
import { springs } from "../lib/motion";
import { Press } from "./Press";

/** About how wide a letter of a label is, before iOS makes text larger. */
const glyph = 9.5;

export type Choice<Value extends string> = { value: Value; label: string; count?: number };

/** A few choices of equal width where one is picked. Its fill slides to the picked one. */
export function ChoiceGroup<Value extends string>({
  label,
  value,
  options,
  onChange,
}: {
  /** What is being chosen, for VoiceOver. */
  label: string;
  /** Left out while nothing is picked yet. */
  value: Value | undefined;
  options: readonly Choice<Value>[];
  onChange: (value: Value) => void;
}) {
  const still = useReducedMotion();
  const [width, setWidth] = useState(0);
  const each = width / options.length;
  // Large text stops growing where the longest label would be cut, so they all keep one size.
  const fits = Math.max(1, ...(width ? [Math.min(...options.map(({ label: text, count }) => (each - (count ? 46 : 20)) / (text.length * glyph)))] : []));
  const picked = options.findIndex((option) => option.value === value);
  const at = useSharedValue(picked);
  useEffect(() => {
    // The first pick has nowhere to slide from.
    at.set(still || picked < 0 || at.get() < 0 ? picked : withSpring(picked, springs.snappy));
  }, [at, picked, still]);
  const fill = useAnimatedStyle(() => ({ width: each, transform: [{ translateX: at.get() * each }] }));
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      className="min-h-8 flex-row"
    >
      {picked < 0 ? null : <Animated.View pointerEvents="none" style={fill} className="absolute inset-y-0 left-0 rounded-lg bg-control-hover" />}
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Press
            key={option.value}
            hitSlop={{ top: 5, bottom: 5 }}
            accessibilityRole="radio"
            accessibilityLabel={option.count ? `${option.label}, ${option.count} unread` : option.label}
            accessibilityState={{ checked: selected }}
            wash="rounded-lg bg-row-active"
            className="flex-1 flex-row items-center justify-center gap-1.5 rounded-lg px-2 py-1"
            onPress={() => {
              if (selected) return;
              void Haptics.selectionAsync();
              onChange(option.value);
            }}
          >
            <Text oneLine maxFontSizeMultiplier={fits} weight="medium" tone={selected ? "bright" : "muted"} className="shrink">{option.label}</Text>
            <CountMark count={option.count ?? 0} />
          </Press>
        );
      })}
    </View>
  );
}
