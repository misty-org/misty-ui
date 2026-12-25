import { X } from "lucide-react-native";
import { useEffect } from "react";
import { AccessibilityInfo, View } from "react-native";
import Animated, { FadeInUp, FadeOutUp, useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "../controls/Button";
import { IconButton } from "../controls/IconButton";
import { Text } from "../display/Text";

export type PassingNoticeProps = {
  message: string;
  tone?: "default" | "error";
  action?: { label: string; onPress: () => void };
  onClose: () => void;
  /** Milliseconds until it goes by itself. Without them it stays until it is closed. */
  goesAfter?: number;
};

/** News that comes while the person is somewhere else in the app. It lies over the top of any page. */
export function PassingNotice({ message, tone = "default", action, onClose, goesAfter }: PassingNoticeProps) {
  const { top } = useSafeAreaInsets();
  const still = useReducedMotion();
  useEffect(() => AccessibilityInfo.announceForAccessibility(message), [message]);
  useEffect(() => {
    if (!goesAfter) return;
    const timer = setTimeout(onClose, goesAfter);
    return () => clearTimeout(timer);
  }, [goesAfter, message, onClose]);
  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      entering={still ? undefined : FadeInUp.duration(180)}
      exiting={still ? undefined : FadeOutUp.duration(140)}
      pointerEvents="box-none"
      style={{ top: top + 4.5 }}
      className="absolute inset-x-3 items-center"
    >
      <View className="w-full max-w-[480px] flex-row items-start gap-1 rounded-xl border-[0.5px] border-charcoal-border-strong bg-charcoal-card py-2 pr-1.5 pl-3.5">
        <View className="min-w-0 flex-1 gap-2 py-1.5">
          <Text size="meta" tone={tone === "error" ? "danger" : "default"}>{message}</Text>
          {action ? <Button size="sm" label={action.label} onPress={action.onPress} className="self-start" /> : null}
        </View>
        <IconButton label="Close" icon={X} onPress={onClose} />
      </View>
    </Animated.View>
  );
}
