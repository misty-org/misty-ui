import { memo, useEffect, useState } from "react";
import { AppState, View, type LayoutChangeEvent } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import {
  nextMove,
  startingMove,
  stepWalker,
  walkerSize,
  type Pose,
  type WalkerState,
} from "../../../src/layout/toolbar_walkers";
import { BotIcon } from "../icons/BotIcon";
import { Mark } from "../icons/Mark";

type Drawn = Pose & { x: number };
const standing: Drawn = { x: 0, lift: 0, rot: 0, sx: 1, sy: 1 };

const Walker = memo(function Walker({ id, index, crew }: { id: string; index: number; crew: SharedValue<Drawn[]> }) {
  const place = useAnimatedStyle(() => {
    const { x, lift } = crew.get()[index] ?? standing;
    return { transform: [{ translateX: x }, { translateY: -lift }] };
  });
  const body = useAnimatedStyle(() => {
    const { rot, sx, sy } = crew.get()[index] ?? standing;
    return { transform: [{ rotate: `${rot}deg` }, { scaleX: sx }, { scaleY: sy }] };
  });
  const [kind, seed = id, variant] = id.split(":");
  return (
    <Animated.View style={[{ position: "absolute", left: 0, bottom: 4, width: walkerSize }, place]}>
      <Animated.View style={[{ alignItems: "center", transformOrigin: "bottom" }, body]}>
        {kind === "bot" ? <BotIcon seed={seed} variant={variant} size={walkerSize + 4} /> : <Mark of={id} size={walkerSize} />}
      </Animated.View>
    </Animated.View>
  );
});

/**
 * The person's agents and bots walking along a bar's bottom edge, with the desktop's own steps.
 * `ids` are `engine:<id>` and `bot:<id>[:variant]`. They stop while the app is in the background or
 * the page is covered (`paused`), and aren't drawn with Reduce Motion on or without room to walk.
 */
export function Walkers({ ids, paused }: { ids: readonly string[]; paused?: boolean }) {
  const still = useReducedMotion();
  const [width, setWidth] = useState(0);
  const [awake, setAwake] = useState(AppState.currentState !== "background");
  const crew = useSharedValue<Drawn[]>([]);
  const names = ids.join(",");
  const roomy = width >= walkerSize * 3;

  useEffect(() => {
    const listener = AppState.addEventListener("change", (state) => setAwake(state === "active"));
    return () => listener.remove();
  }, []);

  const [walkers, setWalkers] = useState<WalkerState[]>([]);
  const count = ids.length;
  useEffect(() => {
    if (!roomy) return;
    setWalkers(
      Array.from({ length: count }, (_, index) => ({
        x: ((index + 0.5) / count) * (width - walkerSize),
        y: 0,
        vy: 0,
        dir: index % 2 ? 1 : -1,
        move: startingMove(Math.random),
      })),
    );
  }, [count, names, roomy, width]);

  useEffect(() => {
    if (still || paused || !awake || !roomy || !walkers.length) return;
    let last = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < 1000 / 30 - 1) return;
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      crew.set(
        walkers.map((walker) => {
          const { pose, done } = stepWalker(walker, dt, 0, width);
          if (done) {
            if (Math.random() < 0.5) walker.dir = Math.random() < 0.5 ? 1 : -1;
            walker.move = nextMove(walker.dir, Math.random);
          }
          return { ...pose, x: walker.x };
        }),
      );
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [awake, crew, paused, roomy, still, walkers, width]);

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="flex-1 self-stretch opacity-90"
      onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
    >
      {still || !roomy ? null : ids.map((id, index) => <Walker key={id} id={id} index={index} crew={crew} />)}
    </View>
  );
}
