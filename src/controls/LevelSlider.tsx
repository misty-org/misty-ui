"use client";

import * as SliderPrimitive from "@radix-ui/react-slider";
import * as React from "react";

import { cn } from "../class_names";
import { prefersReducedMotion } from "../gestures/motion";
import { springAt, type SpringConfig } from "../gestures/spring";
import { createLevelEffects, type LevelScene } from "./level_effects";
import "./level_slider.css";

export interface LevelSliderProps {
  /** How many levels there are, weakest first. At least two. */
  levels: number;
  /** The level it stands on, from 0. */
  value: number;
  /** The level under the thumb while it is dragged. */
  onValueChange?(value: number): void;
  /** The level picked: the thumb was let go, or a key moved it. */
  onValueCommit?(value: number): void;
  "aria-label": string;
  /** The level in words, such as "High". */
  "aria-valuetext"?: string;
  disabled?: boolean;
  /** Layout only. */
  className?: string;
}

const tones = ["blue", "violet", "pink", "orange"] as const;

/** The fill's color at a level from 0 to 1, for the words and marks that go with it. */
export function levelTone(power: number): string {
  const at = Math.min(1, Math.max(0, power)) * (tones.length - 1);
  const index = Math.min(tones.length - 2, Math.floor(at));
  const share = Math.round((at - index) * 100);
  if (share <= 0) return `var(--color-tone-${tones[index]})`;
  if (share >= 100) return `var(--color-tone-${tones[index + 1]})`;
  return `color-mix(in oklab, var(--color-tone-${tones[index + 1]}) ${share}%, var(--color-tone-${tones[index]}))`;
}

// Loose enough to pass its stop and swing back once; under a finger it follows closely.
const settling: SpringConfig = { stiffness: 380, damping: 21, mass: 1 };
const following: SpringConfig = { stiffness: 900, damping: 46, mass: 1 };
/** How much of the way between two levels the thumb follows the pointer; the stop holds the rest. */
const give = 0.45;
/** The room around the pill for the burst, in px. */
const room = 14;

/**
 * A few named levels, weakest to strongest, on one lit pill: how hard a model thinks. The thumb is a
 * drop on a spring that leans toward the pointer and snaps onto each level with a burst; the fill is
 * a comet's tail that turns from cool to hot, and its sparks grow in number and speed with the level,
 * until the top one, where a light keeps sweeping through it. With reduced motion it is a still pill whose thumb goes
 * straight to its level. It draws only while it is mounted, so keep it in a popup, never standing on
 * a page. For a plain range (volume, size) use `Slider`.
 *
 * ```tsx
 * <LevelSlider aria-label="Reasoning effort" levels={4} value={2} aria-valuetext="High"
 *   onValueCommit={(level) => setEffort(levels[level])} />
 * ```
 */
export function LevelSlider(props: LevelSliderProps) {
  const { levels, value, disabled } = props;
  const last = Math.max(1, levels - 1);
  const root = React.useRef<HTMLSpanElement>(null);
  const fill = React.useRef<HTMLSpanElement>(null);
  const thumb = React.useRef<HTMLSpanElement>(null);
  const halo = React.useRef<HTMLSpanElement>(null);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  /** Where the pointer is between the levels, while it drags. */
  const pointer = React.useRef<number | undefined>(undefined);
  const latest = React.useRef({ value, last });
  React.useLayoutEffect(() => {
    latest.current = { value, last };
  });

  React.useLayoutEffect(() => {
    const element = root.current;
    if (!element) return;
    const context = canvas.current?.getContext?.("2d");
    const effects = createLevelEffects();
    let width = 0;
    let height = 0;
    let at = latest.current.value / latest.current.last;
    let speed = 0;
    let shown = latest.current.value;
    let before = 0;
    let frame = 0;

    const paint = () => {
      const travel = width - height;
      const x = height / 2 + at * travel;
      // It stretches along its way as it moves, like a drop.
      const stretch = Math.min(0.32, Math.abs(speed * travel) / 2600);
      const press = pointer.current === undefined ? 1 : 1.1;
      const tone = levelTone(at);
      element.style.setProperty("--level-tone", tone);
      element.style.setProperty("--level-tail", levelTone(at - 0.3));
      element.style.setProperty("--level-x", `${x}px`);
      if (fill.current) {
        const rest = Math.max(0, width - x - height / 2);
        fill.current.style.clipPath = `inset(0 ${rest}px 0 0 round ${height / 2}px)`;
      }
      if (thumb.current) {
        thumb.current.style.transform = `translate3d(${x}px, 0, 0) translateX(-50%) scale(${press * (1 + stretch)}, ${press * (1 - stretch * 0.55)})`;
      }
      if (halo.current) {
        halo.current.style.transform = `translate3d(${x}px, 0, 0) translateX(-50%)`;
        halo.current.style.opacity = String(0.25 + at * 0.6);
      }
      return x;
    };
    const measure = () => {
      width = element.offsetWidth;
      height = element.offsetHeight;
      const surface = canvas.current;
      if (surface) {
        const scale = window.devicePixelRatio || 1;
        surface.width = Math.round((width + room * 2) * scale);
        surface.height = Math.round((height + room * 2) * scale);
        context?.setTransform(scale, 0, 0, scale, 0, 0);
      }
      paint();
    };
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(0.04, before ? (now - before) / 1000 : 0);
      before = now;
      const { value: level, last: top } = latest.current;
      const still = prefersReducedMotion();
      const lean = pointer.current === undefined ? 0 : (pointer.current - level) * give;
      const goal = Math.min(1, Math.max(0, (level + lean) / top));
      if (still) {
        at = level / top;
        speed = 0;
      } else {
        const spring = pointer.current === undefined ? settling : following;
        ({ value: at, velocity: speed } = springAt(spring, at, goal, speed, dt));
        // The pill's ends are walls: the thumb bounces off them.
        if (at < 0 || at > 1) {
          at = Math.min(1, Math.max(0, at));
          speed *= -0.3;
        }
      }
      const x = paint();
      if (!context) return;
      if (still) {
        shown = level;
        context.clearRect(0, 0, width + room * 2, height + room * 2);
        return;
      }
      const scene: LevelScene = {
        width,
        height,
        room,
        x,
        power: at,
        // A canvas can't read a variable, so it takes the color as the browser worked it out.
        tone: getComputedStyle(element).color,
      };
      // The burst waits for the thumb to land.
      if (level !== shown && Math.abs(at * top - level) < 0.12) {
        shown = level;
        effects.burst(scene);
      }
      effects.step(scene, dt);
      effects.draw(context, scene);
    };

    measure();
    const watch = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(measure);
    watch?.observe(element);
    frame = requestAnimationFrame(tick);
    return () => {
      watch?.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  const follow = (event: React.PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const share = (event.clientX - box.left - box.height / 2) / (box.width - box.height);
    pointer.current = Math.min(1, Math.max(0, share)) * last;
  };
  const release = () => {
    pointer.current = undefined;
  };
  const stops = (className: string) =>
    Array.from({ length: levels }, (_, index) => (
      <span
        key={index}
        className={cn(
          "absolute top-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full",
          className,
        )}
        style={{
          left: `calc(var(--level-height)/2 + (100% - var(--level-height))*${index / last})`,
        }}
      />
    ));

  return (
    <SliderPrimitive.Root
      ref={root}
      data-slot="level-slider"
      data-top={value === last}
      className={cn(
        "misty-level relative isolate flex h-(--level-height) w-full touch-none select-none items-center rounded-full text-(--level-tone)",
        disabled ? "cursor-not-allowed opacity-50" : "cursor-grab active:cursor-grabbing",
        props.className,
      )}
      min={0}
      max={last}
      step={1}
      value={[value]}
      disabled={disabled}
      onValueChange={([next]) => props.onValueChange?.(next ?? value)}
      onValueCommit={([next]) => props.onValueCommit?.(next ?? value)}
      onPointerDown={(event) => {
        if (!disabled && event.button === 0) follow(event);
      }}
      onPointerMove={(event) => {
        if (pointer.current !== undefined) follow(event);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
    >
      <span
        ref={halo}
        aria-hidden="true"
        className="pointer-events-none absolute -inset-y-3 left-0 -z-10 aspect-square"
      >
        <span className="misty-level-halo absolute inset-0 rounded-full" />
      </span>
      <SliderPrimitive.Track className="misty-level-track absolute inset-0 rounded-full">
        {stops("bg-cream-muted")}
      </SliderPrimitive.Track>
      <span
        ref={fill}
        aria-hidden="true"
        className="misty-level-fill pointer-events-none absolute inset-0 overflow-hidden rounded-full"
      >
        <span className="misty-level-light" />
        <span className="misty-level-light" />
        <span className="misty-level-sheen" />
        {stops("bg-white/70")}
      </span>
      <canvas
        ref={canvas}
        aria-hidden="true"
        className="pointer-events-none absolute"
        style={{
          inset: -room,
          width: `calc(100% + ${room * 2}px)`,
          height: `calc(100% + ${room * 2}px)`,
        }}
      />
      <span
        ref={thumb}
        aria-hidden="true"
        className="misty-level-thumb pointer-events-none absolute inset-y-1 left-0 aspect-square rounded-full"
      />
      {/* The thumb that takes the keys and is read aloud. The drop above is only its picture. */}
      <SliderPrimitive.Thumb
        aria-label={props["aria-label"]}
        aria-valuetext={props["aria-valuetext"]}
        className="block size-(--level-height) rounded-full opacity-0 outline-none"
      />
    </SliderPrimitive.Root>
  );
}

/** A level's name beside its slider, in the level's own color. It rolls in from the way the level moved. */
export function LevelName(props: { level: number; levels: number; children: string }) {
  const { level, levels } = props;
  const [moved, setMoved] = React.useState({ level, from: 1 });
  if (moved.level !== level) setMoved({ level, from: level > moved.level ? 1 : -1 });
  return (
    <span
      key={level}
      data-slot="level-name"
      className="misty-level-name inline-block text-control font-semibold"
      style={
        {
          color: levelTone(level / Math.max(1, levels - 1)),
          "--level-from": moved.from,
        } as React.CSSProperties
      }
    >
      {props.children}
    </span>
  );
}
