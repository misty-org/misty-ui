import { memo, useEffect } from "react";
import { Image, View } from "react-native";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from "react-native-svg";
import {
  BOT_MOTION,
  BOT_SHAPE_PATHS,
  BOT_SPRITES,
  hashSeed,
  parseBotMascot,
  pickBotSprite,
  type BotIconState,
  type BotMascotAccessory,
  type BotMascotEyewear,
  type BotSpriteVariant,
} from "@misty-ui/shared/icons/botSprites";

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

function MascotAccessory({ accessory }: { accessory: BotMascotAccessory }) {
  switch (accessory) {
    case "antenna":
      return (
        <G stroke="#ffffff" strokeWidth={1.2} fill="none" strokeLinecap="round">
          <Line x1={12} y1={3.4} x2={12} y2={1.3} />
          <Circle cx={12} cy={1.3} r={1.1} fill="#ffffff" />
        </G>
      );
    case "crown":
      return <Path d="M7.5 4.2 8.6 1.5 12 3.2 15.4 1.5 16.5 4.2Z" fill="#f7c948" />;
    case "halo":
      return <Ellipse cx={12} cy={2.1} rx={5.2} ry={1.2} fill="none" stroke="#f7c948" strokeWidth={1.2} />;
    case "headphones":
      return (
        <G stroke="#1f2328" strokeWidth={1.4} fill="none">
          <Path d="M3.2 12.2a8.8 8.8 0 0 1 17.6 0" />
          <Rect x={1.8} y={10.2} width={2.4} height={4.8} rx={1} fill="#1f2328" />
          <Rect x={19.8} y={10.2} width={2.4} height={4.8} rx={1} fill="#1f2328" />
        </G>
      );
    case "leaf":
      return <Path d="M12 3.4c.4-2.1 2.5-3 4.3-2.5-.3 1.9-1.7 3.2-4.3 2.5Z" fill="#4ade80" />;
    default:
      return null;
  }
}

function MascotEyewear({ eyewear }: { eyewear: BotMascotEyewear }) {
  switch (eyewear) {
    case "glasses":
      return (
        <G stroke="#18181b" strokeWidth={1.1} fill="rgba(255,255,255,0.22)">
          <Rect x={6.3} y={9.8} width={4.8} height={4.2} rx={1.4} />
          <Rect x={12.9} y={9.8} width={4.8} height={4.2} rx={1.4} />
          <Line x1={11.1} y1={11.8} x2={12.9} y2={11.8} />
        </G>
      );
    case "shades":
      return (
        <G fill="#111214" stroke="#ffffff" strokeWidth={0.6}>
          <Rect x={6.1} y={9.7} width={5.2} height={4.1} rx={1.3} />
          <Rect x={12.7} y={9.7} width={5.2} height={4.1} rx={1.3} />
          <Line x1={11.3} y1={11.4} x2={12.7} y2={11.4} strokeWidth={1.1} />
        </G>
      );
    case "visor":
      return (
        <Rect
          x={5.5}
          y={9.6}
          width={13}
          height={4.4}
          rx={2.1}
          fill="rgba(17,24,39,0.78)"
          stroke="#93c5fd"
          strokeWidth={0.8}
        />
      );
    case "monocle":
      return (
        <G stroke="#f7c948" strokeWidth={1.1} fill="rgba(255,255,255,0.18)">
          <Circle cx={14.7} cy={12} r={2.6} />
          <Line x1={17.1} y1={13.4} x2={18.3} y2={17.6} strokeWidth={0.8} />
        </G>
      );
    default:
      return null;
  }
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
  const customMascot = parseBotMascot(variant);
  const sprite: BotSpriteVariant = customMascot
    ? {
        id: variant ?? "mascot",
        color: customMascot.color,
        stroke: customMascot.color === "#151618" ? "rgba(255,255,255,0.22)" : undefined,
        shape: customMascot.shape,
        eyes: [
          [9.4, 12.1, 1.5, 2.6, 0],
          [14.6, 12.1, 1.5, 2.6, 0],
        ],
      }
    : (BOT_SPRITES.find((item) => item.id === variant) ?? pickBotSprite(seed));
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
  if (variant && variant.startsWith("data:image/")) {
    return (
      <Image
        source={{ uri: variant }}
        style={[box, { borderRadius: Math.max(4, Math.round(size * 0.25)) }]}
        resizeMode="cover"
        accessible={false}
      />
    );
  }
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
        {customMascot ? (
          <Svg {...box} viewBox="0 0 24 24" style={{ position: "absolute" }}>
            <MascotEyewear eyewear={customMascot.eyewear} />
            <MascotAccessory accessory={customMascot.accessory} />
          </Svg>
        ) : null}
      </Animated.View>
    </View>
  );
});
