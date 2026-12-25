import type { ReactNode } from "react";
import { Pressable, View, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { cn } from "../lib/class_names";

export type PressProps = Omit<PressableProps, "children" | "style"> & {
  /** The fill a finger draws, with the corners of what it covers. */
  wash?: string;
  /** Sits in something that scrolls: the fill waits, so starting a scroll doesn't flash it. */
  scrolls?: boolean;
  /** What it opens is open beside it, so the fill stays. */
  active?: boolean;
  /** For a size or place that is measured, not chosen. */
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

/** Anything a finger presses. The fill shows at once and fades as the finger lifts; nothing shrinks. */
export function Press({
  wash = "bg-control-active rounded-lg",
  scrolls,
  active,
  className,
  children,
  onPressIn,
  onPressOut,
  ...props
}: PressProps) {
  const pressed = useSharedValue(0);
  const fill = useAnimatedStyle(() => ({ opacity: pressed.get() }));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={active === undefined ? undefined : { selected: active }}
      unstable_pressDelay={scrolls ? 100 : 0}
      {...props}
      onPressIn={(event) => {
        pressed.set(1);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        pressed.set(withTiming(0, { duration: 200 }));
        onPressOut?.(event);
      }}
      className={className}
    >
      {active ? <View pointerEvents="none" className={cn("absolute inset-0", wash)} /> : null}
      <Animated.View pointerEvents="none" style={fill} className={cn("absolute inset-0", wash)} />
      {children}
    </Pressable>
  );
}
