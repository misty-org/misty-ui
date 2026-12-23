import { ArrowDown, X } from "lucide-react-native";
import { useEffect, type ReactNode } from "react";
import { View } from "react-native";
import Animated, {
  FadeInDown,
  FadeOutDown,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { Button } from "../controls/Button";
import { IconButton } from "../controls/IconButton";
import { Text } from "../display/Text";
import { cn } from "../lib/class_names";

/** The top of a chat's history, once its first message is in view. */
export function ChannelWelcome({ mark, title, line }: { mark: ReactNode; title: string; line: string }) {
  return (
    <View className="items-center gap-1 px-6 pt-8 pb-4">
      <View className="mb-2">{mark}</View>
      <Text size="display" tone="bright" weight="semibold" accessibilityRole="header" className="text-center">{title}</Text>
      <Text size="body" tone="muted" className="text-center">{line}</Text>
    </View>
  );
}

/** A line across the history: a day, or where what the person hasn't read begins. */
export function ChannelDivider({ label, kind = "date" }: { label: string; kind?: "date" | "new" }) {
  const line = cn("h-px flex-1", kind === "new" ? "bg-charcoal-border-strong" : "bg-charcoal-border");
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={label} className="flex-row items-center gap-2 px-4 pt-5 pb-1">
      <View className={line} />
      <Text size="caption" weight="medium" tone="muted">{label}</Text>
      {kind === "new" ? null : <View className={line} />}
    </View>
  );
}

function TypingDot({ at }: { at: number }) {
  const still = useReducedMotion();
  const opacity = useSharedValue(still ? 0.7 : 0.25);
  useEffect(() => {
    if (still) return;
    opacity.set(withDelay(at * 160, withRepeat(withSequence(withTiming(1, { duration: 360 }), withTiming(0.25, { duration: 740 })), -1)));
    return () => cancelAnimation(opacity);
  }, [at, opacity, still]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return <Animated.View style={style} className="size-1 rounded-full bg-cream-muted" />;
}

/** Who is writing right now, over the message box. It keeps its room so the box never jumps. */
export function TypingLine({ label }: { label?: string }) {
  return (
    <View accessibilityLiveRegion="polite" className="min-h-5 flex-row items-center gap-1.5 px-5">
      {label ? (
        <>
          <View className="flex-row gap-0.5">{[0, 1, 2].map((at) => <TypingDot key={at} at={at} />)}</View>
          <Text oneLine size="caption" tone="muted" className="min-w-0 flex-1">{label}</Text>
        </>
      ) : null}
    </View>
  );
}

/** Floats over the foot of a chat while the person reads further up, and brings them back down. */
export function JumpToLatest({ shown, onPress }: { shown: boolean; onPress: () => void }) {
  if (!shown) return null;
  return (
    <Animated.View entering={FadeInDown.duration(200)} exiting={FadeOutDown.duration(150)} className="absolute bottom-1 self-center rounded-lg border-[0.5px] border-charcoal-border-strong bg-charcoal-bg">
      <Button icon={ArrowDown} label="Jump to latest" onPress={onPress} />
    </Animated.View>
  );
}

/** Over a message box's text: what is being answered or edited, and a way out of it. */
export function ComposerContext({ label, text, onCancel }: { label: string; text: string; onCancel: () => void }) {
  return (
    <View className="flex-row items-center gap-2 pl-1">
      <Text oneLine size="caption" tone="muted" className="min-w-0 flex-1">
        <Text size="caption" weight="medium">{label}</Text>
        {`  ${text}`}
      </Text>
      <IconButton label="Cancel" icon={X} onPress={onCancel} />
    </View>
  );
}
