import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { cn } from "../lib/class_names";

export type RunState = "waiting" | "working" | "failed" | "done" | "idle";

/** Something new that wasn't read yet is a mark too, on a run that isn't doing anything. */
type Marked = RunState | "unread";

const fills: Record<Marked, string> = {
  waiting: "bg-state-waiting",
  working: "bg-state-working",
  failed: "bg-state-failed",
  done: "bg-state-done",
  idle: "bg-state-idle",
  unread: "bg-cream",
};
const names: Record<Marked, string> = {
  waiting: "Needs you",
  working: "Working",
  failed: "Stopped",
  done: "Finished",
  idle: "Idle",
  unread: "Unread",
};

/** How a run stands, as one dot at the end of its row. Only work in progress moves, slowly. */
export function StateMark({ state }: { state: Marked }) {
  const still = useReducedMotion();
  const breathes = state === "working" && !still;
  const opacity = useSharedValue(1);
  useEffect(() => {
    if (!breathes) return;
    opacity.set(withRepeat(withTiming(0.35, { duration: 800, easing: Easing.inOut(Easing.ease) }), -1, true));
    return () => {
      cancelAnimation(opacity);
      opacity.set(1);
    };
  }, [breathes, opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return (
    <View accessible accessibilityLabel={names[state]} className="size-4 items-center justify-center">
      <Animated.View style={style} className={cn("size-2 rounded-full", fills[state])} />
    </View>
  );
}
