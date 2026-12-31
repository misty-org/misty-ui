import { X } from "lucide-react-native";
import { useEffect } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { Button } from "../controls/Button";
import { IconButton } from "../controls/IconButton";
import { Text } from "../display/Text";

export type ProgressRowProps = {
  /** What is happening, or how it ended. */
  label: string;
  /** How far it is, or what went wrong. */
  line?: string;
  /** From 0 to 1 while it goes on. Leave it out while that isn't known, and once it has ended. */
  part?: number;
  failed?: boolean;
  /** The button at its end: Stop while it goes on, and what takes the row away after that. */
  end?: { label: string; onPress: () => void };
  /** One thing to do about how it ended, such as trying again. */
  action?: { label: string; onPress: () => void };
};

/** Something that takes a while, with how far it is and a way to stop it. */
export function ProgressRow({ label, line, part, failed, end, action }: ProgressRowProps) {
  const still = useReducedMotion();
  const share = Math.min(1, Math.max(0, part ?? 0));
  const at = useSharedValue(share);
  useEffect(() => {
    at.set(still ? share : withTiming(share, { duration: 200 }));
  }, [at, share, still]);
  const fill = useAnimatedStyle(() => ({ width: `${at.get() * 100}%` }));
  const now = Math.round(share * 100);
  return (
    <View className="gap-2 px-4 py-2.5">
      <View className="flex-row items-center gap-3">
        <View
          accessible
          accessibilityRole={part === undefined ? "text" : "progressbar"}
          accessibilityLabel={[label, line].filter(Boolean).join(", ")}
          accessibilityValue={part === undefined ? undefined : { min: 0, max: 100, now }}
          className="min-w-0 flex-1"
        >
          <Text oneLine={!failed} weight="medium">{label}</Text>
          {line ? <Text size="meta" tone={failed ? "failed" : "muted"} className="tabular-nums">{line}</Text> : null}
        </View>
        {end ? <IconButton label={end.label} icon={X} onPress={end.onPress} /> : null}
      </View>
      {part === undefined ? null : (
        <View className="h-1 overflow-hidden rounded-full bg-control-active">
          <Animated.View style={fill} className="h-full rounded-full bg-cream-bright" />
        </View>
      )}
      {action ? <Button label={action.label} onPress={action.onPress} className="self-start" /> : null}
    </View>
  );
}
