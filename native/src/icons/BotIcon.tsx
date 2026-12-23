import { memo, useEffect } from "react";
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
import Svg, { Circle, Ellipse, G, Path, Rect } from "react-native-svg";
import {
  BOT_MOTION,
  BOT_SHAPE_PATHS,
  BOT_SPRITES,
  hashSeed,
  pickBotSprite,
  type BotIconState,
  type BotSpriteVariant,
} from "../../../src/icons/bot_sprites";

type Track = { times: number[]; values: number[] };

const evenly = (count: number) => Array.from({ length: count }, (_, at) => at / (count - 1));

/** One axis of an SVG keyframe list, such as the x of `0 0;0 0.3;0 0`. */
function track(text: string, axis = 0, times?: string): Track {
  const values = text.split(";").map((frame) => Number(frame.split(" ")[axis]));
  return { values, times: times ? times.split(";").map(Number) : evenly(values.length) };
}

function tracksOf(state: BotIconState) {
  const motion = BOT_MOTION[state];
  return {
    motion,
    y: track(motion.translate, 1),
    scaleX: track(motion.scale, 0),
    scaleY: track(motion.scale, 1),
    tilt: track(motion.tilt),
    eyeX: track(motion.eyes, 0),
    eyeY: track(motion.eyes, 1),
    blink: track(motion.blink, 0, motion.blinkTimes),
  };
}
const tracks = {
  idle: tracksOf("idle"),
  working: tracksOf("working"),
  needs_you: tracksOf("needs_you"),
};

function at({ times, values }: Track, seconds: number, length: number) {
  "worklet";
  const share = (seconds % length) / length;
  let next = 1;
  while (next < times.length - 1 && times[next]! < share) next++;
  const from = times[next - 1]!;
  const part = (share - from) / (times[next]! - from);
  return values[next - 1]! + (values[next]! - values[next - 1]!) * part;
}

function Shape({ sprite }: { sprite: BotSpriteVariant }) {
  const paint = sprite.stroke
    ? { fill: sprite.color, stroke: sprite.stroke, strokeWidth: 1.25 }
    : { fill: sprite.color };
  if (sprite.shape === "orb") return <Circle cx={12} cy={12} r={9.6} {...paint} />;
  if (sprite.shape === "pillow")
    return <Rect x={3.1} y={2.7} width={17.8} height={18.6} rx={6.2} {...paint} />;
  return <Path d={BOT_SHAPE_PATHS[sprite.shape]} {...paint} />;
}

/** A clock that repeats at a point where every one of a bot's movements starts over. */
const lap = 5040;

export { BOT_SPRITES };

/** A bot's face: the desktop's shapes, colors and movement, picked from the same `seed`. */
export const BotIcon = memo(function BotIcon({
  seed = "",
  variant,
  state = "idle",
  size = 24,
}: {
  seed?: string;
  variant?: string;
  state?: BotIconState;
  size?: number;
}) {
  const still = useReducedMotion();
  const sprite = BOT_SPRITES.find((item) => item.id === variant) ?? pickBotSprite(seed);
  const phase = seed ? ((hashSeed(seed) % 1000) / 1000) * 2.6 : 0;
  const clock = useSharedValue(0);
  const unit = size / 24;
  const moves = tracks[state];

  useEffect(() => {
    if (still) return;
    clock.set(0);
    clock.set(withRepeat(withTiming(lap, { duration: lap * 1000, easing: Easing.linear }), -1));
    return () => cancelAnimation(clock);
  }, [clock, still, state]);

  const body = useAnimatedStyle(() => {
    if (still) return {};
    const now = clock.get() + phase;
    const { motion } = moves;
    return {
      transform: [
        { translateY: at(moves.y, now, motion.bob) * unit },
        { rotate: `${at(moves.tilt, now, motion.tiltTime)}deg` },
        { scaleX: at(moves.scaleX, now, motion.bob) },
        { scaleY: at(moves.scaleY, now, motion.bob) },
      ],
    };
  });
  const eyeLine = (sprite.eyes[0][1] + sprite.eyes[1][1]) / 2;
  const eyes = useAnimatedStyle(() => {
    if (still) return {};
    const now = clock.get() + phase;
    const { motion } = moves;
    return {
      transform: [
        { translateX: at(moves.eyeX, now, motion.eyeTime) * unit },
        { translateY: at(moves.eyeY, now, motion.eyeTime) * unit },
        { scaleY: at(moves.blink, now, motion.blinkTime) },
      ],
    };
  });
  const box = { width: size, height: size };
  return (
    <View style={box} accessible={false}>
      <Animated.View style={[box, body]}>
        <Svg {...box} viewBox="0 0 24 24">
          <Shape sprite={sprite} />
        </Svg>
        <Animated.View
          style={[box, { position: "absolute", transformOrigin: [size / 2, eyeLine * unit, 0] }, eyes]}
        >
          <Svg {...box} viewBox="0 0 24 24">
            {sprite.eyes.map(([x, y, rx, ry, turn]) => (
              <G key={x} transform={`translate(${x} ${y}) rotate(${turn})`}>
                <Ellipse rx={rx} ry={ry} fill="#ffffff" />
              </G>
            ))}
          </Svg>
        </Animated.View>
      </Animated.View>
    </View>
  );
});
