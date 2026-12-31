import { BotIcon, type BotIconState } from "../icons/BotIcon";
import { Mark } from "../icons/Mark";
import { lastBeat } from "../icons/faceBeat";
import {
  nextMove,
  startingMove,
  stepWalker,
  walkerSize,
  type Pose,
  type WalkerState,
} from "@misty-ui/shared/layout/toolbarWalkers";

/** One of the crew, drawn: an `engine:<id>` mark or a `bot:<seed>[:variant]` face, whose variant can hold colons. */
export function WalkerSprite({ id, state }: { id: string; state?: BotIconState }) {
  const [kind, seed = id, ...variant] = id.split(":");
  return kind === "bot" ? (
    // `walkCrew` moves the ones that walk and makes them blink. Only one that stands moves by itself.
    <BotIcon
      animated={Boolean(state)}
      state={state}
      seed={seed}
      variant={variant.join(":") || undefined}
      size={walkerSize + 4}
    />
  ) : (
    <Mark of={id} size={walkerSize} aria-hidden />
  );
}

/** A crew that all walks, each ready to be moved. */
export function WalkerSprites({ ids }: { ids: readonly string[] }) {
  return ids.map((id) => (
    <span key={id} data-walker={id}>
      <WalkerSprite id={id} />
    </span>
  ));
}

export interface Edges {
  left: number;
  right: number;
}

interface Walker {
  node: HTMLElement;
  state: WalkerState;
  pose: Pose;
}

/**
 * The crew steps 25 times a second, all at the same moments, and faces move on every other step. The whole window is drawn again for
 * each step, however small the figures are, so one shared step costs the same as a single walker's.
 */
const stepMs = 40;
/** How many steps are planned at a time: ten seconds of them. */
const planSteps = 250;
/** Hops are worked out in finer steps than they are drawn in, or they would lose height. */
const fineSteps = 4;

const standing: Pose = { lift: 0, rot: 0, sx: 1, sy: 1 };

const transformOf = ({ state: { x }, pose: { lift, rot, sx, sy } }: Walker) =>
  `translate3d(${x.toFixed(1)}px, ${(-lift).toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;

function takeStep(walker: Walker, { left, right }: Edges) {
  const { state } = walker;
  for (let fine = 0; fine < fineSteps; fine++) {
    const { pose, done } = stepWalker(state, stepMs / 1000 / fineSteps, left, right);
    walker.pose = pose;
    if (!done) continue;
    if (Math.random() < 0.5) state.dir = Math.random() < 0.5 ? 1 : -1;
    state.move = nextMove(state.dir, Math.random);
  }
}

/** Every bot in the crew blinks now and then, and looks somewhere else as its eyes open. */
function blinking(host: HTMLElement) {
  const faces = [
    ...host.querySelectorAll<SVGGElement>("[data-walker]:not([data-standing]) [data-bot-eyes]"),
  ];
  let timer = 0;
  const set = (eyes: SVGGElement, open: string) => {
    for (const eye of eyes.querySelectorAll("ellipse")) eye.style.scale = open;
  };
  const wait = () => {
    timer = window.setTimeout(() => {
      const eyes = faces[Math.floor(Math.random() * faces.length)]!;
      set(eyes, "1 0.12");
      timer = window.setTimeout(() => {
        const across = (Math.random() * 2.6 - 1.3).toFixed(2);
        eyes.style.translate = `${across}px ${(Math.random() - 0.6).toFixed(2)}px`;
        set(eyes, "");
        wait();
      }, 120);
    }, (1_500 + Math.random() * 2_500) / faces.length);
  };
  if (faces.length) wait();
  return () => {
    window.clearTimeout(timer);
    for (const eyes of faces) set(eyes, "");
  };
}

/**
 * Walks the crew drawn in `host` between the edges `findEdges` measures, or lets them stand while it
 * finds none. Each walk is planned ten seconds ahead and handed to the browser's compositor, so no
 * code runs for a step and they keep walking while the page is busy. Nothing runs in a hidden window.
 * Those marked `data-standing` stay out of it. `places` says where each sets off, and is told where it stopped.
 */
export function walkCrew(
  host: HTMLElement,
  findEdges: () => Edges | null,
  places = new Map<string, number>(),
) {
  const crew = host.querySelectorAll<HTMLElement>("[data-walker]:not([data-standing])");
  const walkers: Walker[] = [...crew].map(
    (node, index) => ({
      node,
      pose: standing,
      state: { x: 0, y: 0, vy: 0, dir: index % 2 ? 1 : -1, move: startingMove(Math.random) },
    }),
  );
  let placed = false;
  let edges: Edges | null = null;
  let plan: { start: number; steps: number[][]; animations: Animation[] } | undefined;
  let timer = 0;
  let looking = 0;
  let stopBlinking = () => {};

  const place = ({ left, right }: Edges) => {
    placed = true;
    const span = Math.max(0, right - left - walkerSize);
    walkers.forEach((walker, index) => {
      walker.state.x =
        places.get(walker.node.dataset.walker!) ?? left + ((index + 0.5) / walkers.length) * span;
    });
  };

  const walk = (start: number) => {
    edges = findEdges();
    if (!edges) return halt();
    if (!placed) place(edges);
    const between = edges;
    const before = plan?.animations ?? [];
    const steps: number[][] = [];
    const animations = walkers.map((walker) => {
      const transform = [transformOf(walker)];
      const xs = [walker.state.x];
      for (let step = 0; step < planSteps; step++) {
        takeStep(walker, between);
        transform.push(transformOf(walker));
        xs.push(walker.state.x);
      }
      steps.push(xs);
      const animation = walker.node.animate(
        { transform },
        { duration: planSteps * stepMs, easing: `steps(${planSteps})`, fill: "forwards" },
      );
      animation.startTime = start;
      return animation;
    });
    for (const animation of before) animation.cancel();
    plan = { start, steps, animations };
    const end = start + planSteps * stepMs;
    timer = window.setTimeout(() => {
      // Everyone holds the last step while the page is too busy to plan the next one.
      walk(performance.now() - end < stepMs ? end : lastBeat());
    }, end - performance.now());
  };

  /** Ends the walk with everyone standing where they are. */
  const halt = () => {
    window.clearTimeout(timer);
    stopBlinking();
    stopBlinking = () => {};
    if (!plan) return;
    const step = Math.floor((performance.now() - plan.start) / stepMs);
    walkers.forEach((walker, index) => {
      const xs = plan!.steps[index]!;
      const { state } = walker;
      Object.assign(state, { x: xs[Math.max(0, Math.min(step, planSteps))], y: 0, vy: 0 });
      state.move = startingMove(Math.random);
      walker.pose = standing;
      places.set(walker.node.dataset.walker!, state.x);
      walker.node.style.transform = transformOf(walker);
    });
    for (const animation of plan.animations) animation.cancel();
    plan = undefined;
  };

  const start = () => {
    halt();
    if (document.hidden || typeof host.animate !== "function") return;
    walk(lastBeat());
    if (plan) stopBlinking = blinking(host);
  };

  /** Call when the space may have changed: once it settles, they set off again only if it did. */
  const look = () => {
    window.clearTimeout(looking);
    looking = window.setTimeout(() => {
      const now = findEdges();
      if (now?.left !== edges?.left || now?.right !== edges?.right) start();
    }, 150);
  };

  start();
  document.addEventListener("visibilitychange", start);
  return {
    look,
    stop: () => {
      window.clearTimeout(looking);
      halt();
      document.removeEventListener("visibilitychange", start);
    },
  };
}
