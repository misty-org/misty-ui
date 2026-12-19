export const walkerSize = 22;

const gravity = 900;

export type MoveKind = "idle" | "walk" | "dance" | "slide" | "air";
type Phase = "crouch" | "fly" | "land";

export interface Move {
  kind: MoveKind;
  t: number;
  dur: number;
  speed: number;
  dir: 1 | -1;
  dist: number;
  vx: number;
  vy: number;
  spin: number;
  rot: number;
  phase: Phase;
  crouch: number;
}

export interface WalkerState {
  x: number;
  y: number;
  vy: number;
  dir: 1 | -1;
  move: Move;
}

export interface Pose {
  lift: number;
  rot: number;
  sx: number;
  sy: number;
}

type Random = () => number;

const between = (random: Random, low: number, high: number) => low + random() * (high - low);
const apexSpeed = (apex: number) => Math.sqrt(2 * gravity * apex);

function blank(kind: MoveKind, dir: 1 | -1): Move {
  return {
    kind,
    t: 0,
    dur: 0,
    speed: 0,
    dir,
    dist: 0,
    vx: 0,
    vy: 0,
    spin: 0,
    rot: 0,
    phase: "crouch",
    crouch: 0.09,
  };
}

function hop(dir: 1 | -1, random: Random, apex: number, spin = 0): Move {
  return {
    ...blank("air", dir),
    vx: dir * between(random, 30, 50),
    vy: apexSpeed(apex),
    spin,
    crouch: 0.09 + random() * 0.03,
  };
}

const plans: ReadonlyArray<{ weight: number; make: (dir: 1 | -1, random: Random) => Move }> = [
  {
    weight: 3,
    make: (dir, random) => ({
      ...blank("walk", dir),
      dur: between(random, 2.5, 6),
      speed: between(random, 22, 34),
    }),
  },
  {
    weight: 1.5,
    make: (dir, random) => ({
      ...blank("slide", dir),
      dur: 0.55,
      dist: between(random, 60, 100),
    }),
  },
  { weight: 2, make: (dir, random) => hop(dir, random, between(random, 5, 9)) },
  { weight: 1.5, make: (dir, random) => hop(dir, random, between(random, 12, 15)) },
  { weight: 1, make: (dir, random) => ({ ...blank("dance", dir), dur: 1.8 + random() * 0.6 }) },
  { weight: 1, make: (dir, random) => ({ ...hop(dir, random, 13, 360 * dir), vx: 0 }) },
  {
    weight: 1,
    make: (dir, random) => ({ ...blank("idle", dir), dur: between(random, 0.6, 1.6) }),
  },
];

export function nextMove(dir: 1 | -1, random: Random): Move {
  const total = plans.reduce((sum, plan) => sum + plan.weight, 0);
  let pick = random() * total;
  for (const plan of plans) {
    pick -= plan.weight;
    if (pick <= 0) return plan.make(dir, random);
  }
  return plans[0]!.make(dir, random);
}

export function startingMove(random: Random): Move {
  return { ...blank("idle", random() < 0.5 ? 1 : -1), dur: random() * 1.5 };
}

export function stepWalker(
  walker: WalkerState,
  dt: number,
  left: number,
  right: number,
): { pose: Pose; done: boolean } {
  const move = walker.move;
  const pose: Pose = { lift: 0, rot: 0, sx: 1, sy: 1 };
  let done = false;
  move.t += dt;

  if (move.kind === "idle") {
    pose.sy = 1 + Math.sin(move.t * 3) * 0.015;
    done = move.t >= move.dur;
  } else if (move.kind === "walk") {
    walker.dir = move.dir;
    walker.x += move.dir * move.speed * dt;
    const phase = move.t * (move.speed / 5.5);
    pose.rot = Math.sin(phase) * 4;
    pose.lift = Math.abs(Math.sin(phase)) * 1.2;
    pose.sy = 1 - Math.abs(Math.sin(phase)) * 0.03;
    done = move.t >= move.dur;
  } else if (move.kind === "dance") {
    const phase = move.t * 11;
    pose.rot = Math.sin(phase) * 11;
    pose.lift = Math.abs(Math.sin(phase)) * 4;
    pose.sx = 1 + Math.sin(phase * 2) * 0.04;
    pose.sy = 1 - Math.sin(phase * 2) * 0.04;
    done = move.t >= move.dur;
  } else if (move.kind === "slide") {
    const u = Math.min(1, move.t / move.dur);
    walker.x += move.dir * ((3 * (1 - u) ** 2 * move.dist) / move.dur) * dt;
    pose.rot = move.dir * 13 * (1 - u);
    pose.sx = 1 + 0.18 * (1 - u);
    pose.sy = 1 - 0.1 * (1 - u);
    done = u >= 1;
  } else if (move.phase === "crouch") {
    const u = Math.min(1, move.t / move.crouch);
    pose.sy = 1 - 0.22 * u;
    pose.sx = 1 + 0.16 * u;
    if (move.t >= move.crouch) {
      move.phase = "fly";
      move.t = 0;
      walker.vy = move.vy;
      walker.y = 0;
    }
  } else if (move.phase === "fly") {
    walker.vy -= gravity * dt;
    walker.y += walker.vy * dt;
    walker.x += move.vx * dt;
    move.rot += (move.spin / ((2 * move.vy) / gravity)) * dt;
    const stretch = Math.min(0.14, Math.abs(walker.vy) / 1500);
    pose.sy = 1 + stretch;
    pose.sx = 1 - stretch * 0.7;
    pose.rot = move.spin
      ? move.rot
      : Math.max(-9, Math.min(9, (move.vx / 60) * 8)) * (walker.vy > 0 ? 1 : 0.4);
    pose.lift = walker.y;
    if (walker.y <= 0 && walker.vy < 0) {
      walker.y = 0;
      move.phase = "land";
      move.t = 0;
    }
  } else {
    const u = Math.min(1, move.t / 0.14);
    pose.sy = 1 - 0.24 * (1 - u);
    pose.sx = 1 + 0.18 * (1 - u);
    done = u >= 1;
  }

  if (walker.x <= left) {
    walker.x = left;
    walker.dir = 1;
    move.dir = 1;
    move.vx = Math.abs(move.vx);
  }
  const edge = right - walkerSize;
  if (walker.x >= edge) {
    walker.x = Math.max(left, edge);
    walker.dir = -1;
    move.dir = -1;
    move.vx = -Math.abs(move.vx);
  }
  return { pose, done };
}
