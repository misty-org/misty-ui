import { useSyncExternalStore } from "react";
import {
  BOT_MOTION,
  BOT_SHAPE_PATHS,
  BOT_SPRITES,
  hashSeed,
  pickBotSprite,
  type BotIconState,
  type BotSpriteVariant,
} from "./bot_sprites";

export { BOT_SPRITES, pickBotSprite, type BotIconState, type BotSpriteVariant };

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
  variant?: BotSpriteVariant["id"];
  size?: number;
  className?: string;
}) {
  const still = useSyncExternalStore(subscribe, reduced, () => true);
  const moving = animated && !still;
  const sprite =
    (variant ? BOT_SPRITES.find((v) => v.id === variant) : undefined) ?? pickBotSprite(seed);
  const phase = seed ? ((hashSeed(seed) % 1000) / 1000) * 2.6 : 0;
  const begin = phase > 0 ? `${phase.toFixed(2)}s` : "0s";

  const motion = BOT_MOTION[state];

  return (
    <svg
      className={className ? `misty-bot-sprite ${className}` : "misty-bot-sprite"}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      data-bot-sprite={sprite.id}
    >
      <g transform="translate(12 12)">
        <g>
          {moving ? (
            <>
              <animateTransform
                attributeName="transform"
                type="translate"
                values={motion.translate}
                dur={`${motion.bob}s`}
                begin={begin}
                repeatCount="indefinite"
              />
              <animateTransform
                attributeName="transform"
                type="rotate"
                additive="sum"
                values={motion.tilt}
                dur={`${motion.tiltTime}s`}
                begin={begin}
                repeatCount="indefinite"
              />
              <animateTransform
                attributeName="transform"
                type="scale"
                additive="sum"
                values={motion.scale}
                dur={`${motion.bob}s`}
                begin={begin}
                repeatCount="indefinite"
              />
            </>
          ) : null}

          <g transform="translate(-12 -12)">
            <SpriteShape variant={sprite} />

            {/* Expressive white pill eyes */}
            <g>
              {moving ? (
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  values={motion.eyes}
                  dur={`${motion.eyeTime}s`}
                  begin={begin}
                  repeatCount="indefinite"
                />
              ) : null}
              {sprite.eyes.map(([cx, cy, rx, ry, rot], i) => (
                <g key={i} transform={`translate(${cx} ${cy}) rotate(${rot})`}>
                  <ellipse cx="0" cy="0" rx={rx} ry={ry} fill="#ffffff">
                    {moving ? (
                      <animate
                        attributeName="ry"
                        values={motion.blink
                          .split(";")
                          .map((f) => (ry * Number(f)).toFixed(2))
                          .join(";")}
                        keyTimes={motion.blinkTimes}
                        dur={`${motion.blinkTime}s`}
                        begin={begin}
                        repeatCount="indefinite"
                      />
                    ) : null}
                  </ellipse>
                </g>
              ))}
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}
