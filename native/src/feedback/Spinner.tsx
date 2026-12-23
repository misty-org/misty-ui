import { LoaderCircle } from "lucide-react-native";
import { useEffect } from "react";
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { Icon, type iconSize } from "../icons/Icon";
import type { ThemeColor } from "../lib/theme";

/** The one loading indicator. It holds still with Reduce Motion on. */
export function Spinner({ label = "Loading", size = "standard", color = "cream-muted" }: { label?: string; size?: keyof typeof iconSize | number; color?: ThemeColor }) {
  const still = useReducedMotion();
  const turn = useSharedValue(0);
  useEffect(() => {
    if (still) return;
    turn.set(withRepeat(withTiming(360, { duration: 900, easing: Easing.linear }), -1));
    return () => cancelAnimation(turn);
  }, [still, turn]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get()}deg` }] }));
  return (
    <Animated.View accessible accessibilityRole="progressbar" accessibilityLabel={label} style={style}>
      <Icon icon={LoaderCircle} size={size} color={color} />
    </Animated.View>
  );
}
