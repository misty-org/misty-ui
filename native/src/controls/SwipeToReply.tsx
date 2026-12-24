import * as Haptics from "expo-haptics";
import { Reply } from "lucide-react-native";
import type { ReactNode } from "react";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { Icon } from "../icons/Icon";
import { springs } from "../lib/motion";

const reach = 54;
const tick = () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

/** A message pulled to the left to answer it. It ticks where letting go will reply. */
export function SwipeToReply({ onReply, children }: { onReply: () => void; children: ReactNode }) {
  const offset = useSharedValue(0);
  const armed = useSharedValue(false);
  const pull = usePanGesture({
    activeOffsetX: -16,
    failOffsetX: 10,
    failOffsetY: [-10, 10],
    onUpdate: (event) => {
      "worklet";
      const pulled = Math.max(0, -event.translationX - 16);
      offset.set(-(pulled < reach ? pulled : reach + (pulled - reach) * 0.2));
      const now = pulled >= reach;
      if (now && !armed.get()) scheduleOnRN(tick);
      armed.set(now);
    },
    onDeactivate: (event) => {
      "worklet";
      if (armed.get() && !event.canceled) scheduleOnRN(onReply);
    },
    onFinalize: () => {
      "worklet";
      armed.set(false);
      offset.set(withSpring(0, springs.snappy));
    },
  });
  const row = useAnimatedStyle(() => ({ transform: [{ translateX: offset.get() }] }));
  const glyph = useAnimatedStyle(() => ({ opacity: Math.min(1, -offset.get() / reach) }));
  return (
    <GestureDetector gesture={pull}>
      <Animated.View>
        <Animated.View style={glyph} pointerEvents="none" className="absolute inset-y-0 right-5 justify-center">
          <Icon icon={Reply} size="leading" color="cream-bright" />
        </Animated.View>
        <Animated.View style={row}>{children}</Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}
