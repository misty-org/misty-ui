import {
  easings,
  springPath,
  springs,
  tweenPath,
  type Easing,
  type EasingName,
  type SpringConfig,
  type SpringName,
} from "@misty-ui/shared/gestures/spring";

/** What a gesture may move: only the compositor's own properties, never layout. */
export type MotionValues = {
  x: number;
  y: number;
  scale: number;
  opacity: number;
};

type Key = keyof MotionValues;
const keys: Key[] = ["x", "y", "scale", "opacity"];
const identity: MotionValues = { x: 0, y: 0, scale: 1, opacity: 1 };

/** How long a reduced-motion crossfade takes, in ms. */
export const crossfadeDuration = 180;

export type MoverAnimation = {
  /** A preset's name or a spring of its own. Defaults to `snappy`. */
  spring?: SpringName | SpringConfig;
  /** The speed each value has as the spring starts, per second (a finger's release velocity). */
  velocity?: Partial<MotionValues>;
  /**
   * A tween in place of the spring, as Android's Material motion moves: `duration` in ms on
   * `easing` (a Material easing's name, control points, or a function of progress). It takes no
   * velocity.
   */
  tween?: {
    duration: number;
    easing: EasingName | Easing | ((progress: number) => number);
  };
  /**
   * With reduced motion, cross-fade the opacity to its target while the rest jumps, rather than
   * jumping all of it, so the person still sees where something went.
   */
  fade?: boolean;
};

/**
 * Moves one element by `transform` and `opacity` only: `set` writes at most once a frame while a
 * finger drags it, and `animate` hands a spring (or a tween) to the compositor as a Web Animations
 * track that carries the finger's speed on. With reduced motion `animate` jumps straight to the
 * end, or with `fade` cross-fades its opacity there over `crossfadeDuration`.
 */
export type Mover = {
  get(): MotionValues;
  set(values: Partial<MotionValues>): void;
  animate(to: Partial<MotionValues>, options?: MoverAnimation): Promise<void>;
  stop(): void;
};

/** Whether the person asked for less motion, from the system or Misty's own setting. */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  if (document.documentElement.dataset.reduceMotion === "true") return true;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

function transformOf(values: MotionValues): string {
  const move = `translate3d(${values.x}px, ${values.y}px, 0)`;
  return values.scale === 1 ? move : `${move} scale(${values.scale})`;
}

/** A Mover for `element`, starting from `initial` (no movement by default). */
export function createMover(element: HTMLElement, initial?: Partial<MotionValues>): Mover {
  let values: MotionValues = { ...identity, ...initial };
  let frame = 0;
  let running: {
    animation: Animation;
    tracks: Record<Key, number[]>;
    duration: number;
    resolve: () => void;
  } | null = null;

  const write = () => {
    frame = 0;
    element.style.transform = transformOf(values);
    element.style.opacity = values.opacity === 1 ? "" : String(values.opacity);
  };
  const current = (): MotionValues => {
    if (!running) return values;
    const time = Number(running.animation.currentTime ?? 0) / 1000;
    const progress = running.duration > 0 ? Math.min(1, Math.max(0, time / running.duration)) : 1;
    const out = { ...values };
    for (const key of keys) {
      const track = running.tracks[key];
      const at = progress * (track.length - 1);
      const low = Math.floor(at);
      const from = track[low] ?? values[key];
      const next = track[Math.min(track.length - 1, low + 1)] ?? from;
      out[key] = from + (next - from) * (at - low);
    }
    return out;
  };
  const stop = () => {
    if (!running) return;
    values = current();
    const finished = running;
    running = null;
    finished.animation.cancel();
    write();
    finished.resolve();
  };

  return {
    get: current,
    stop,
    set(next) {
      if (running) stop();
      values = { ...values, ...next };
      if (!frame) frame = requestAnimationFrame(write);
    },
    animate(to, options = {}) {
      const from = current();
      if (running) stop();
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      const target = { ...from, ...to };
      const config =
        typeof options.spring === "object" ? options.spring : springs[options.spring ?? "snappy"];
      const reduced = prefersReducedMotion();
      const fading = reduced && options.fade === true && from.opacity !== target.opacity;
      if ((reduced && !fading) || typeof element.animate !== "function") {
        values = target;
        write();
        return Promise.resolve();
      }
      const tween = options.tween;
      const ease = tween
        ? typeof tween.easing === "string"
          ? easings[tween.easing]
          : tween.easing
        : undefined;
      const tracks = {} as Record<Key, number[]>;
      let duration = 0;
      for (const key of keys) {
        const path = fading
          ? key === "opacity"
            ? tweenPath((t) => t, from[key], target[key], crossfadeDuration)
            : { values: [target[key]], duration: 0 }
          : tween && ease
            ? tweenPath(ease, from[key], target[key], tween.duration)
            : springPath(config, from[key], target[key], options.velocity?.[key] ?? 0, {
                delta: key === "x" || key === "y" ? 0.5 : 0.002,
                speed: key === "x" || key === "y" ? 10 : 0.02,
              });
        tracks[key] = path.values;
        duration = Math.max(duration, path.duration);
      }
      if (duration === 0) {
        values = target;
        write();
        return Promise.resolve();
      }
      const frames = Math.max(...keys.map((key) => tracks[key].length));
      for (const key of keys) {
        const track = tracks[key];
        const last = track.at(-1) ?? target[key];
        while (track.length < frames) track.push(last);
      }
      const keyframes: Keyframe[] = [];
      for (let index = 0; index < frames; index += 1) {
        const at: MotionValues = {
          x: tracks.x[index] ?? target.x,
          y: tracks.y[index] ?? target.y,
          scale: tracks.scale[index] ?? target.scale,
          opacity: tracks.opacity[index] ?? target.opacity,
        };
        keyframes.push({ transform: transformOf(at), opacity: at.opacity });
      }
      values = target;
      element.style.transform = transformOf(target);
      element.style.opacity = target.opacity === 1 ? "" : String(target.opacity);
      const animation = element.animate(keyframes, {
        duration: duration * 1000,
        easing: "linear",
      });
      return new Promise<void>((resolve) => {
        running = { animation, tracks, duration, resolve };
        animation.onfinish = () => {
          if (running?.animation !== animation) return;
          running = null;
          resolve();
        };
      });
    },
  };
}
