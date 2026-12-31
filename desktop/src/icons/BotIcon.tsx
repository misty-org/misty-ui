import { useEffect, useRef, useSyncExternalStore } from "react";
import {
  BOT_MASCOT_ACCESSORIES,
  BOT_MASCOT_COLORS,
  BOT_MASCOT_EYEWEAR,
  BOT_MASCOT_SHAPES,
  BOT_MOTION,
  BOT_SHAPE_PATHS,
  BOT_SPRITES,
  encodeBotMascot,
  hashSeed,
  parseBotMascot,
  pickBotSprite,
  pickFreeBotFace,
  rollRandomMascot,
  type BotIconState,
  type BotMascotAccessory,
  type BotMascotEyewear,
  type BotMascotShape,
  type BotMascotSpec,
  type BotSpriteVariant,
} from "@misty-ui/shared/icons/botSprites";
import { MascotAccessory, MascotEyewear } from "./BotWear";
import { playOnBeat } from "./faceBeat";
import { useIdleMoves } from "./idleMotion";

export {
  BOT_MASCOT_ACCESSORIES,
  BOT_MASCOT_COLORS,
  BOT_MASCOT_EYEWEAR,
  BOT_MASCOT_SHAPES,
  BOT_SPRITES,
  encodeBotMascot,
  parseBotMascot,
  pickBotSprite,
  pickFreeBotFace,
  rollRandomMascot,
  type BotIconState,
  type BotMascotAccessory,
  type BotMascotEyewear,
  type BotMascotShape,
  type BotMascotSpec,
  type BotSpriteVariant,
};

const query = "(prefers-reduced-motion: reduce)";
const subscribe = (notify: () => void) => {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const list = window.matchMedia(query);
  list.addEventListener("change", notify);
  return () => list.removeEventListener("change", notify);
};
const reduced = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia(query).matches
    : false;

const lengths = (values: string) =>
  values.split(";").map((pair) => pair.split(" ").map((value) => `${value}px`).join(" "));

/** Starts the face's motion for `state`, and returns what ends it. */
function moveFace(face: SVGSVGElement, state: BotIconState, shift: number) {
  const body = face.querySelector<SVGGElement>("[data-bot-body]");
  const eyes = face.querySelector<SVGGElement>("[data-bot-eyes]");
  if (!body || !eyes || typeof body.animate !== "function") return;
  const motion = BOT_MOTION[state];
  const play = (node: Element, frames: PropertyIndexedKeyframes, seconds: number) =>
    node.animate(frames, { duration: seconds * 1000, iterations: Infinity });
  const blink = {
    scale: motion.blink.split(";").map((open) => `1 ${open}`),
    offset: motion.blinkTimes.split(";").map(Number),
  };
  return playOnBeat(
    [
      play(body, { translate: lengths(motion.translate) }, motion.bob),
      play(body, { rotate: motion.tilt.split(";").map((angle) => `${angle}deg`) }, motion.tiltTime),
      play(body, { scale: motion.scale.split(";") }, motion.bob),
      play(eyes, { translate: lengths(motion.eyes) }, motion.eyeTime),
      ...[...eyes.querySelectorAll("ellipse")].map((eye) => play(eye, blink, motion.blinkTime)),
    ],
    shift,
  );
}

function SpriteShape({ variant }: { variant: BotSpriteVariant }) {
  const strokeProps = variant.stroke
    ? { stroke: variant.stroke, strokeWidth: 1.25 }
    : undefined;

  switch (variant.shape) {
    case "orb":
      return <circle cx="12" cy="12" r="9.6" fill={variant.color} {...strokeProps} />;
    case "squircle":
      return (
        <path
          d={BOT_SHAPE_PATHS.squircle}
          fill={variant.color}
          {...strokeProps}
        />
      );
    case "cloud":
      return (
        <path
          d={BOT_SHAPE_PATHS.cloud}
          fill={variant.color}
          {...strokeProps}
        />
      );
    case "gumdrop":
      return (
        <path
          d={BOT_SHAPE_PATHS.gumdrop}
          fill={variant.color}
          {...strokeProps}
        />
      );
    case "pillow":
      return (
        <rect
          x="3.1"
          y="2.7"
          width="17.8"
          height="18.6"
          rx="6.2"
          fill={variant.color}
          {...strokeProps}
        />
      );
    case "drop":
      return (
        <path
          d={BOT_SHAPE_PATHS.drop}
          fill={variant.color}
          {...strokeProps}
        />
      );
  }
}

/**
 * Cute flat-color animated Bot sprite with crisp white pill eyes.
 * Deterministically picks a shape & color from `seed` (or pass `variant`).
 * Respects `prefers-reduced-motion`.
 * - `idle`: soft breathing squish + periodic blink.
 * - `working`: bouncy hop + left-right eye scan.
 * - `needs_you`: eager double-bounce + quick double-blink.
 * A Bot that isn't working moves for a few seconds and then rests for longer (`idleMotion.ts`).
 */
export function BotIcon({
  state = "idle",
  animated = true,
  seed = "",
  variant,
  size = 24,
  className,
}: {
  state?: BotIconState;
  animated?: boolean;
  seed?: string;
  variant?: string;
  size?: number;
  className?: string;
}) {
  const still = useSyncExternalStore(subscribe, reduced, () => true);
  // Only a Bot at work moves all the time.
  const rests = animated && !still && state !== "working";
  const idleMoves = useIdleMoves(rests);
  const moving = animated && !still && (!rests || idleMoves);
  const phase = seed ? (hashSeed(seed) % 1000) * 2.6 : 0;
  const face = useRef<SVGSVGElement>(null);
  useEffect(
    () => (moving && face.current ? moveFace(face.current, state, phase) : undefined),
    [moving, state, phase],
  );
  if (variant && variant.startsWith("data:image/")) {
    return (
      <img
        src={variant}
        alt=""
        width={size}
        height={size}
        className={
          className
            ? `rounded-md object-cover ${className}`
            : "rounded-md object-cover"
        }
        draggable={false}
      />
    );
  }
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
    : ((variant ? BOT_SPRITES.find((v) => v.id === variant) : undefined) ?? pickBotSprite(seed));

  return (
    <svg
      ref={face}
      className={className ? `misty-bot-sprite ${className}` : "misty-bot-sprite"}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      data-bot-sprite={sprite.id}
    >
      <g transform="translate(12 12)">
        <g data-bot-body="">
          <g transform="translate(-12 -12)">
            <SpriteShape variant={sprite} />

            {/* Expressive white pill eyes */}
            <g data-bot-eyes="">
              {sprite.eyes.map(([cx, cy, rx, ry, rot], i) => (
                <g key={i} transform={`translate(${cx} ${cy}) rotate(${rot})`}>
                  <ellipse cx="0" cy="0" rx={rx} ry={ry} fill="#ffffff" />
                </g>
              ))}
            </g>
            {customMascot ? <MascotEyewear eyewear={customMascot.eyewear} /> : null}
            {customMascot ? <MascotAccessory accessory={customMascot.accessory} /> : null}
          </g>
        </g>
      </g>
    </svg>
  );
}
