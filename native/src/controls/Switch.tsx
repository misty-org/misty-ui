import { useEffect } from "react";
import Animated, { interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { useThemeColor } from "../lib/theme";

/**
 * The mark at the end of a row that is on or off. The row itself is what a finger presses, so use
 * `SwitchRow`; this only draws.
 */
export function Switch({ on }: { on: boolean }) {
  const still = useReducedMotion();
  const at = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    at.set(still ? Number(on) : withTiming(Number(on), { duration: 150 }));
  }, [at, on, still]);
  const off = useThemeColor("charcoal-hover");
  const filled = useThemeColor("cream-muted");
  const thumbOff = useThemeColor("charcoal-bg");
  const thumbOn = useThemeColor("cream-bright");
  const track = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(at.get(), [0, 1], [off, filled]) }));
  const thumb = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(at.get(), [0, 1], [thumbOff, thumbOn]),
    transform: [{ translateX: at.get() * 18 }],
  }));
  return (
    <Animated.View pointerEvents="none" style={track} className="h-5 w-9 justify-center rounded-full border-[0.5px] border-control-active px-[1.75px]">
      <Animated.View style={thumb} className="size-4 rounded-full" />
    </Animated.View>
  );
}
