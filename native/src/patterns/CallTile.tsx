import { Hand, HeadphoneOff, MicOff, SignalLow } from "lucide-react-native";
import { useEffect, useState, type ReactNode } from "react";
import { ScrollView, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { handWords } from "../../../src/patterns/call/hand_place";
import { Press } from "../controls/Press";
import { Text } from "../display/Text";
import { Icon } from "../icons/Icon";
import { cn } from "../lib/class_names";
import { hidden } from "../lib/hidden";

export type CallTileProps = {
  /** Who it is, at its foot. */
  name: string;
  /** Their camera or a shared screen. It fills the tile. */
  picture?: ReactNode;
  /** Shown in the middle when there is no picture. */
  face?: ReactNode;
  /** Two fingers bring the picture closer, for reading a shared screen. */
  zooms?: boolean;
  /** Talking now: a ring, over the one a raised hand draws. */
  speaking?: boolean;
  muted?: boolean;
  /** They hear nothing of the call. */
  deafened?: boolean;
  /** Their connection is poor. */
  weak?: boolean;
  hand?: boolean;
  /** Where their hand stands in line, while more than one is up. */
  handPlace?: number;
  /** Rises off the tile and fades. The same emoji with a new `key` plays again. */
  reaction?: { key: string | number; emoji: string };
  /** What a touch does, for VoiceOver. */
  hint?: string;
  onPress?: () => void;
  onLongPress?: () => void;
  className?: string;
};

/** One person in a call: their camera or their face, with their name at its foot. */
export function CallTile({
  name,
  picture,
  face,
  zooms,
  speaking,
  muted,
  deafened,
  weak,
  hand,
  handPlace,
  reaction,
  hint,
  onPress,
  onLongPress,
  className,
}: CallTileProps) {
  const spoken = [
    name,
    speaking && "speaking",
    hand && handWords(handPlace),
    muted && "muted",
    deafened && "deafened",
    weak && "weak connection",
  ].filter(Boolean);
  const frame = cn("min-h-0 min-w-0 flex-1 items-center justify-center overflow-hidden rounded-xl bg-control-hover", className);
  const inside = (
    <>
      {picture ? <View className="absolute inset-0">{zooms ? <Zooming>{picture}</Zooming> : picture}</View> : face}
      <View
        pointerEvents="none"
        className={cn(
          "absolute inset-0 rounded-xl",
          speaking ? "border-2 border-cream-bright" : hand ? "border-2 border-state-waiting" : "border-[0.5px] border-charcoal-border",
        )}
      />
      {weak ? (
        <View className="absolute top-2 left-2 rounded-md bg-charcoal-card p-1">
          <Icon icon={SignalLow} size="detail" color="state-waiting" />
        </View>
      ) : null}
      {reaction ? <Rising key={reaction.key} emoji={reaction.emoji} /> : null}
      <View pointerEvents="none" className="absolute right-2 bottom-2 left-2 flex-row">
        <View className="min-w-0 shrink flex-row items-center gap-1.5 rounded-md bg-charcoal-card px-2 py-0.5">
          {hand ? <Icon icon={Hand} size="detail" color="state-waiting" /> : null}
          {hand && handPlace ? <Text size="caption" tone="bright" className="tabular-nums">{handPlace}</Text> : null}
          {muted ? <Icon icon={MicOff} size="detail" color="cream-bright" /> : null}
          {deafened ? <Icon icon={HeadphoneOff} size="detail" color="cream-bright" /> : null}
          <Text oneLine size="caption" tone="bright" className="min-w-0 shrink">{name}</Text>
        </View>
      </View>
    </>
  );
  // Two fingers need the picture to themselves, so a tile that zooms isn't a button.
  if (zooms || !(onPress || onLongPress))
    return (
      <View accessible={!zooms} accessibilityLabel={spoken.join(", ")} className={frame}>
        {inside}
      </View>
    );
  return (
    <Press
      accessibilityLabel={spoken.join(", ")}
      accessibilityHint={hint}
      wash="rounded-xl bg-control-hover"
      className={frame}
      onPress={onPress}
      onLongPress={onLongPress}
    >
      {inside}
    </Press>
  );
}

function Zooming({ children }: { children: ReactNode }) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  return (
    <ScrollView
      onLayout={({ nativeEvent: { layout } }) => setSize({ width: layout.width, height: layout.height })}
      maximumZoomScale={4}
      minimumZoomScale={1}
      bouncesZoom
      centerContent
      showsHorizontalScrollIndicator={false}
      showsVerticalScrollIndicator={false}
      style={{ flex: 1 }}
    >
      <View style={size}>{children}</View>
    </ScrollView>
  );
}

function Rising({ emoji }: { emoji: string }) {
  const still = useReducedMotion();
  const gone = useSharedValue(0);
  useEffect(() => gone.set(withTiming(1, { duration: 2400 })), [gone]);
  const style = useAnimatedStyle(() => ({
    opacity: 1 - gone.get() ** 3,
    transform: [{ translateY: still ? 0 : -90 * gone.get() }],
  }));
  return (
    <Animated.View pointerEvents="none" {...hidden()} style={style} className="absolute inset-x-0 bottom-12 items-center">
      <Text size="display">{emoji}</Text>
    </Animated.View>
  );
}
