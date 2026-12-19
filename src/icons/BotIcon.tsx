import { useSyncExternalStore } from "react";

export type BotIconState = "idle" | "working" | "needs_you";

export interface BotSpriteVariant {
  id: string;
  color: string;
  stroke?: string;
  /** Solid silhouette path or element in a 24x24 viewBox. */
  shape: "orb" | "squircle" | "cloud" | "drop" | "gumdrop" | "pillow";
  /** Eye positions [x, y, rx, ry, rotateDeg] */
  eyes: readonly [
    readonly [number, number, number, number, number],
    readonly [number, number, number, number, number],
  ];
}

export const BOT_SPRITES: readonly BotSpriteVariant[] = [
  {
    id: "teal-squircle",
    color: "#43b3a0",
    shape: "squircle",
    eyes: [
      [9.4, 12.1, 1.55, 2.8, 0],
      [14.6, 12.1, 1.55, 2.8, 0],
    ],
  },
  {
    id: "orange-orb",
    color: "#eb702b",
    shape: "orb",
    eyes: [
      [9.4, 11.4, 1.4, 2.55, 4],
      [14.6, 11.4, 1.4, 2.55, -4],
    ],
  },
  {
    id: "amber-cloud",
    color: "#f2a43b",
    shape: "cloud",
    eyes: [
      [9.6, 13.7, 1.35, 2.5, 0],
      [14.4, 13.7, 1.35, 2.5, 0],
    ],
  },
  {
    id: "pink-gumdrop",
    color: "#e84a9b",
    shape: "gumdrop",
    eyes: [
      [9.7, 13.6, 1.35, 2.35, 0],
      [14.3, 13.6, 1.35, 2.35, 0],
    ],
  },
  {
    id: "violet-squircle",
    color: "#8054f0",
    shape: "squircle",
    eyes: [
      [9.4, 12.0, 1.4, 2.55, -4],
      [14.6, 12.0, 1.4, 2.55, -4],
    ],
  },
  {
    id: "blue-pillow",
    color: "#2e7cf6",
    shape: "pillow",
    eyes: [
      [9.3, 12.4, 2.05, 2.15, 0],
      [14.7, 12.4, 2.05, 2.15, 0],
    ],
  },
  {
    id: "slate-drop",
    color: "#6e7378",
    shape: "drop",
    eyes: [
      [9.6, 14.0, 1.5, 2.0, 0],
      [14.5, 13.8, 1.3, 1.75, 0],
    ],
  },
  {
    id: "umber-orb",
    color: "#8a5c32",
    shape: "orb",
    eyes: [
      [9.3, 12.0, 1.65, 2.9, 0],
      [14.7, 12.0, 1.65, 2.9, 0],
    ],
  },
  {
    id: "ink-orb",
    color: "#151618",
    stroke: "rgba(255,255,255,0.22)",
    shape: "orb",
    eyes: [
      [9.6, 11.4, 1.45, 2.55, -3],
      [14.6, 11.4, 1.45, 2.55, -3],
    ],
  },
] as const;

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

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function pickBotSprite(seed: string): BotSpriteVariant {
  if (!seed) return BOT_SPRITES[0];
  return BOT_SPRITES[hashSeed(seed) % BOT_SPRITES.length];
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
          d="M12 2.4c5.9 0 9.6 2.8 9.6 9.6s-3.7 9.6-9.6 9.6S2.4 18.8 2.4 12 6.1 2.4 12 2.4Z"
          fill={variant.color}
          {...strokeProps}
        />
      );
    case "cloud":
      return (
        <path
          d="M7.2 20.6c-2.8 0-4.9-2-4.9-4.5 0-1.9 1.2-3.5 3-4.1.2-3.3 2.8-5.9 6.1-5.9 2.6 0 4.8 1.5 5.8 3.8 2.7.5 4.7 2.8 4.7 5.5 0 2.9-2.4 5.2-5.4 5.2H7.2Z"
          fill={variant.color}
          {...strokeProps}
        />
      );
    case "gumdrop":
      return (
        <path
          d="M12 3.1c1.8 0 3.1 1.7 4.9 5.1l3.6 6.8c1.9 3.6.3 6.6-3.7 6.6H7.2c-4 0-5.6-3-3.7-6.6l3.6-6.8C8.9 4.8 10.2 3.1 12 3.1Z"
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
          d="M10.4 3.4c.7-1 2.2-1 2.9 0 3.8 5.2 7.5 8.9 7.5 12.1 0 3.7-3.4 6.4-8.8 6.4s-8.8-2.7-8.8-6.4c0-3.2 3.7-6.9 7.2-12.1Z"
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

  const blinkDur = state === "needs_you" ? "2.4s" : state === "working" ? "3.6s" : "3.6s";
  const blinkKeyTimes =
    state === "needs_you"
      ? "0;0.34;0.41;0.48;0.55;0.62;1"
      : "0;0.82;0.88;0.94;1";
  const eyeScaleValues =
    state === "needs_you" ? "1;1;0.12;1;0.12;1;1" : "1;1;0.12;1;1";

  const bobDur = state === "working" ? "1.05s" : state === "needs_you" ? "1.25s" : "2.8s";
  const bodyScaleValues =
    state === "working"
      ? "1 1;1.07 0.93;0.95 1.06;1 1"
      : state === "needs_you"
        ? "1 1;1.09 0.91;0.94 1.07;1.05 0.95;0.97 1.03;1 1"
        : "1 1;1.04 0.96;0.98 1.03;1 1";
  const bodyTranslateValues =
    state === "working"
      ? "0 0;0 0.55;0 -1.35;0 0"
      : state === "needs_you"
        ? "0 0;0 0.5;0 -1.8;0 0.35;0 -1.1;0 0"
        : "0 0;0 0.3;0 -0.8;0 0";
  const bodyTiltValues =
    state === "working"
      ? "0;-5.5;5.5;0"
      : state === "needs_you"
        ? "0;-7.5;7.5;-5;5;0"
        : "0;-2.5;2.5;0";
  const eyeMoveValues =
    state === "working"
      ? "0 0;-1.55 -0.15;1.55 -0.15;-1.3 0.3;1.3 0.3;0 0"
      : state === "needs_you"
        ? "0 -0.65;-1.05 -0.75;1.05 -0.75;0 -0.7;0 0"
        : "0 0;-1.2 -0.35;0.9 -0.6;1.3 0.2;-0.5 0.45;0 0";
  const eyeMoveDur = state === "working" ? "1.5s" : state === "needs_you" ? "1.6s" : "4.8s";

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
                values={bodyTranslateValues}
                dur={bobDur}
                begin={begin}
                repeatCount="indefinite"
              />
              <animateTransform
                attributeName="transform"
                type="rotate"
                additive="sum"
                values={bodyTiltValues}
                dur={state === "idle" ? "4.0s" : state === "working" ? "1.6s" : "1.4s"}
                begin={begin}
                repeatCount="indefinite"
              />
              <animateTransform
                attributeName="transform"
                type="scale"
                additive="sum"
                values={bodyScaleValues}
                dur={bobDur}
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
                  values={eyeMoveValues}
                  dur={eyeMoveDur}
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
                        values={eyeScaleValues
                          .split(";")
                          .map((f) => (ry * Number(f)).toFixed(2))
                          .join(";")}
                        keyTimes={blinkKeyTimes}
                        dur={blinkDur}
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
