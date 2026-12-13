/**
 * A spring's physics: how stiff it is, how much it is damped and how heavy what it moves is. Every
 * motion in Misty's touch layer runs on one of `springs`, never a duration and a curve of its own.
 */
export type SpringConfig = { stiffness: number; damping: number; mass: number };

/**
 * The shared springs: `snappy` for small things that answer a finger (a row settling, a switch),
 * `gentle` for what moves on its own (a page sliding in), `sheet` for sheets rising and settling on
 * their detents.
 */
export const springs = {
  snappy: { stiffness: 440, damping: 38, mass: 1 },
  gentle: { stiffness: 300, damping: 34, mass: 1 },
  sheet: { stiffness: 224, damping: 27.5, mass: 1 },
} as const satisfies Record<string, SpringConfig>;

export type SpringName = keyof typeof springs;

/** A spring's position and velocity at a moment: `value` in the caller's units, `velocity` per second. */
export type SpringSample = { value: number; velocity: number };

/**
 * Where a spring is `t` seconds after it was let go at `from` with `velocity` (units per second),
 * pulled toward `to`. Solved exactly for under, critical and over damping, so it never drifts.
 */
export function springAt(
  config: SpringConfig,
  from: number,
  to: number,
  velocity: number,
  t: number,
): SpringSample {
  const { stiffness, damping, mass } = config;
  const x0 = from - to;
  const omega = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  if (zeta < 1) {
    const omegaD = omega * Math.sqrt(1 - zeta * zeta);
    const a = x0;
    const b = (velocity + zeta * omega * x0) / omegaD;
    const decay = Math.exp(-zeta * omega * t);
    const cos = Math.cos(omegaD * t);
    const sin = Math.sin(omegaD * t);
    const x = decay * (a * cos + b * sin);
    const v =
      decay * ((b * omegaD - zeta * omega * a) * cos - (a * omegaD + zeta * omega * b) * sin);
    return { value: to + x, velocity: v };
  }
  if (zeta === 1) {
    const b = velocity + omega * x0;
    const decay = Math.exp(-omega * t);
    const x = decay * (x0 + b * t);
    const v = decay * (b - omega * (x0 + b * t));
    return { value: to + x, velocity: v };
  }
  const root = Math.sqrt(zeta * zeta - 1);
  const r1 = -omega * (zeta - root);
  const r2 = -omega * (zeta + root);
  const c2 = (velocity - r1 * x0) / (r2 - r1);
  const c1 = x0 - c2;
  const e1 = Math.exp(r1 * t);
  const e2 = Math.exp(r2 * t);
  return {
    value: to + c1 * e1 + c2 * e2,
    velocity: c1 * r1 * e1 + c2 * r2 * e2,
  };
}

/** How close to rest a spring must be to count as settled. */
export type SpringRest = { delta: number; speed: number };

const defaultRest: SpringRest = { delta: 0.5, speed: 10 };
const step = 1 / 120;
const longest = 4;

/** How many seconds the spring takes to settle within `rest` of its target, at most four. */
export function springDuration(
  config: SpringConfig,
  from: number,
  to: number,
  velocity = 0,
  rest: SpringRest = defaultRest,
): number {
  if (from === to && velocity === 0) return 0;
  for (let t = step; t < longest; t += step) {
    const sample = springAt(config, from, to, velocity, t);
    if (Math.abs(sample.value - to) <= rest.delta && Math.abs(sample.velocity) <= rest.speed) {
      return t;
    }
  }
  return longest;
}

/**
 * The spring's path as values one frame apart (60 a second), from `from` to exactly `to`: what a
 * Web Animations track plays, so the compositor runs the spring and the finger's speed carries on.
 */
export function springPath(
  config: SpringConfig,
  from: number,
  to: number,
  velocity = 0,
  rest: SpringRest = defaultRest,
): { values: number[]; duration: number } {
  const duration = springDuration(config, from, to, velocity, rest);
  if (duration === 0) return { values: [to], duration: 0 };
  const frames = Math.max(2, Math.ceil(duration * 60));
  const values: number[] = [];
  for (let index = 0; index < frames; index += 1) {
    values.push(springAt(config, from, to, velocity, (index / frames) * duration).value);
  }
  values.push(to);
  return { values, duration };
}

/**
 * The spring as a CSS `linear()` easing from rest to rest, with how long it runs in milliseconds:
 * for CSS animations and transitions that can't take a velocity (a sheet opening).
 */
export function springEasing(config: SpringConfig): {
  easing: string;
  duration: number;
} {
  const rest = { delta: 0.001, speed: 0.01 };
  const { values, duration } = springPath(config, 0, 1, 0, rest);
  const stride = Math.max(1, Math.round(values.length / 40));
  const points: number[] = [];
  for (let index = 0; index < values.length; index += stride) points.push(values[index]);
  if (points[points.length - 1] !== 1) points.push(1);
  const text = points.map((value) => Number(value.toFixed(4)).toString()).join(", ");
  return { easing: `linear(${text})`, duration: Math.round(duration * 1000) };
}

/**
 * How far something dragged past its edge shows it moved, as iOS's rubber band: one to one at
 * first, giving way more the further it goes, never past `dimension`. `overshoot` may be negative.
 */
export function rubberBand(overshoot: number, dimension: number, constant = 0.55): number {
  if (dimension <= 0) return 0;
  const distance = Math.abs(overshoot);
  const banded = (1 - 1 / ((distance * constant) / dimension + 1)) * dimension;
  return Math.sign(overshoot) * banded;
}

/**
 * Where something let go at `velocity` (units per second) would come to rest if it slid on with
 * iOS's scroll deceleration: how far past the finger a flick carries.
 */
export function project(velocity: number, decelerationRate = 0.998): number {
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);
}

/** A cubic Bézier easing's two control points, as CSS writes `cubic-bezier(x1, y1, x2, y2)`. */
export type Easing = readonly [number, number, number, number];

/**
 * Material 3's easings, which Android's touch pieces move on where iOS's move on `springs`:
 * `emphasized` for what moves across the screen and stays (a page sliding in, the keyboard's
 * track), `emphasizedDecelerate` for what arrives, `emphasizedAccelerate` for what leaves.
 */
export const easings = {
  emphasized: [0.2, 0, 0, 1],
  emphasizedDecelerate: [0.05, 0.7, 0.1, 1],
  emphasizedAccelerate: [0.3, 0, 0.8, 0.15],
} as const satisfies Record<string, Easing>;

export type EasingName = keyof typeof easings;

/** Material 3's durations in ms that Android's tweens take: `medium2` for a page, `long2` for a long move. */
export const durations = { medium2: 300, long2: 500 } as const;

/** How far along an easing is at `progress` (0 to 1), solved for its curve's x as CSS does. */
export function easingAt(easing: Easing, progress: number): number {
  const [x1, y1, x2, y2] = easing;
  if (progress <= 0) return 0;
  if (progress >= 1) return 1;
  const curve = (a: number, b: number, t: number) =>
    3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t;
  const slope = (a: number, b: number, t: number) =>
    3 * a * (1 - t) * (1 - t) + 6 * (b - a) * t * (1 - t) + 3 * (1 - b) * t * t;
  let t = progress;
  for (let index = 0; index < 8; index += 1) {
    const error = curve(x1, x2, t) - progress;
    if (Math.abs(error) < 1e-6) return curve(y1, y2, t);
    const d = slope(x1, x2, t);
    if (Math.abs(d) < 1e-6) break;
    t -= error / d;
  }
  let low = 0;
  let high = 1;
  t = progress;
  for (let index = 0; index < 40; index += 1) {
    const x = curve(x1, x2, t);
    if (Math.abs(x - progress) < 1e-6) break;
    if (x < progress) low = t;
    else high = t;
    t = (low + high) / 2;
  }
  return curve(y1, y2, t);
}

/** The easing as CSS writes it, for a CSS transition that runs on the same curve. */
export function cssEasing(easing: Easing): string {
  return `cubic-bezier(${easing.join(", ")})`;
}

/**
 * A spring's shape from rest to rest as an easing over any duration: for a move whose length is
 * set from outside (the keyboard, which says how long it takes) but should move as the spring does.
 */
export function springCurve(config: SpringConfig): (progress: number) => number {
  const rest = { delta: 0.001, speed: 0.01 };
  const duration = springDuration(config, 0, 1, 0, rest);
  return (progress) => {
    if (progress <= 0) return 0;
    if (progress >= 1 || duration === 0) return 1;
    return springAt(config, 0, 1, 0, progress * duration).value;
  };
}

/**
 * iOS's keyboard as a spring (the system's animation curve 7): what a sheet, a composer or a notice
 * rides on while the keyboard rises or falls, shaped over the duration the keyboard reports.
 */
export const keyboardSpring: SpringConfig = {
  stiffness: 1000,
  damping: 500,
  mass: 3,
};

/**
 * A tween's path as values one frame apart (60 a second), from `from` to exactly `to` over
 * `duration` ms on `easing` (control points, or a function of progress): what a Web Animations
 * track plays for Android's Material motion and a reduced-motion crossfade.
 */
export function tweenPath(
  easing: Easing | ((progress: number) => number),
  from: number,
  to: number,
  duration: number,
): { values: number[]; duration: number } {
  if (duration <= 0 || from === to) return { values: [to], duration: 0 };
  const ease = typeof easing === "function" ? easing : (t: number) => easingAt(easing, t);
  const frames = Math.max(2, Math.ceil((duration / 1000) * 60));
  const values: number[] = [];
  for (let index = 0; index < frames; index += 1) {
    values.push(from + (to - from) * ease(index / frames));
  }
  values.push(to);
  return { values, duration: duration / 1000 };
}
