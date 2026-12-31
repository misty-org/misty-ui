// The bots' shapes, colors and motion, shared by the desktop's BotIcon and the phone's.

export type BotIconState = "idle" | "working" | "needs_you";

/** How a bot moves in each state, as SVG animation values: a list of keyframes split by `;`. */
export interface BotMotion {
  /** Seconds the body's bob and squash take. */
  bob: number;
  translate: string;
  scale: string;
  tiltTime: number;
  tilt: string;
  eyeTime: number;
  eyes: string;
  blinkTime: number;
  blink: string;
  blinkTimes: string;
}

export const BOT_MOTION: Record<BotIconState, BotMotion> = {
  idle: {
    bob: 2.8,
    translate: "0 0;0 0.3;0 -0.8;0 0",
    scale: "1 1;1.04 0.96;0.98 1.03;1 1",
    tiltTime: 4,
    tilt: "0;-2.5;2.5;0",
    eyeTime: 4.8,
    eyes: "0 0;-1.2 -0.35;0.9 -0.6;1.3 0.2;-0.5 0.45;0 0",
    blinkTime: 3.6,
    blink: "1;1;0.12;1;1",
    blinkTimes: "0;0.82;0.88;0.94;1",
  },
  working: {
    bob: 1.05,
    translate: "0 0;0 0.55;0 -1.35;0 0",
    scale: "1 1;1.07 0.93;0.95 1.06;1 1",
    tiltTime: 1.6,
    tilt: "0;-5.5;5.5;0",
    eyeTime: 1.5,
    eyes: "0 0;-1.55 -0.15;1.55 -0.15;-1.3 0.3;1.3 0.3;0 0",
    blinkTime: 3.6,
    blink: "1;1;0.12;1;1",
    blinkTimes: "0;0.82;0.88;0.94;1",
  },
  needs_you: {
    bob: 1.25,
    translate: "0 0;0 0.5;0 -1.8;0 0.35;0 -1.1;0 0",
    scale: "1 1;1.09 0.91;0.94 1.07;1.05 0.95;0.97 1.03;1 1",
    tiltTime: 1.4,
    tilt: "0;-7.5;7.5;-5;5;0",
    eyeTime: 1.6,
    eyes: "0 -0.65;-1.05 -0.75;1.05 -0.75;0 -0.7;0 0",
    blinkTime: 2.4,
    blink: "1;1;0.12;1;0.12;1;1",
    blinkTimes: "0;0.34;0.41;0.48;0.55;0.62;1",
  },
};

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

export type BotMascotShape = BotSpriteVariant["shape"];
export type BotMascotEyewear = "none" | "glasses" | "shades" | "visor" | "monocle";
export type BotMascotAccessory = "none" | "antenna" | "crown" | "halo" | "headphones" | "leaf";

export interface BotMascotSpec {
  shape: BotMascotShape;
  color: string;
  eyewear: BotMascotEyewear;
  accessory: BotMascotAccessory;
}

export const BOT_MASCOT_SHAPES: readonly BotMascotShape[] = [
  "squircle",
  "orb",
  "cloud",
  "gumdrop",
  "pillow",
  "drop",
];

export const BOT_MASCOT_COLORS: readonly string[] = [
  "#43b3a0",
  "#eb702b",
  "#f2a43b",
  "#e84a9b",
  "#8054f0",
  "#2e7cf6",
  "#34a853",
  "#ef4444",
  "#06b6d4",
  "#6e7378",
  "#8a5c32",
  "#151618",
];

export const BOT_MASCOT_EYEWEAR: readonly BotMascotEyewear[] = [
  "none",
  "glasses",
  "shades",
  "visor",
  "monocle",
];

export const BOT_MASCOT_ACCESSORIES: readonly BotMascotAccessory[] = [
  "none",
  "antenna",
  "crown",
  "halo",
  "headphones",
  "leaf",
];

export function encodeBotMascot(spec: BotMascotSpec): string {
  const color = spec.color.replace(/^#/, "").toLowerCase();
  return `mascot:${spec.shape}:${color}:${spec.eyewear}:${spec.accessory}`;
}

export function parseBotMascot(variant: string | undefined | null): BotMascotSpec | null {
  if (!variant || !variant.startsWith("mascot:")) return null;
  const parts = variant.split(":");
  if (parts.length < 5) return null;
  const shape = BOT_MASCOT_SHAPES.includes(parts[1] as BotMascotShape)
    ? (parts[1] as BotMascotShape)
    : "squircle";
  const hex = /^[0-9a-f]{6}$/i.test(parts[2] ?? "") ? `#${parts[2]!.toLowerCase()}` : "#43b3a0";
  const eyewear = BOT_MASCOT_EYEWEAR.includes(parts[3] as BotMascotEyewear)
    ? (parts[3] as BotMascotEyewear)
    : "none";
  const accessory = BOT_MASCOT_ACCESSORIES.includes(parts[4] as BotMascotAccessory)
    ? (parts[4] as BotMascotAccessory)
    : "none";
  return { shape, color: hex, eyewear, accessory };
}

export function rollRandomMascot(): BotMascotSpec {
  const pick = <T,>(arr: readonly T[]): T =>
    arr[Math.floor(Math.random() * arr.length)] ?? arr[0]!;
  return {
    shape: pick(BOT_MASCOT_SHAPES),
    color: pick(BOT_MASCOT_COLORS),
    eyewear: pick(BOT_MASCOT_EYEWEAR),
    accessory: pick(BOT_MASCOT_ACCESSORIES),
  };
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

/** The silhouettes drawn as a path. An orb is a circle and a pillow a rounded rectangle. */
export const BOT_SHAPE_PATHS = {
  squircle: "M12 2.4c5.9 0 9.6 2.8 9.6 9.6s-3.7 9.6-9.6 9.6S2.4 18.8 2.4 12 6.1 2.4 12 2.4Z",
  cloud: "M7.2 20.6c-2.8 0-4.9-2-4.9-4.5 0-1.9 1.2-3.5 3-4.1.2-3.3 2.8-5.9 6.1-5.9 2.6 0 4.8 1.5 5.8 3.8 2.7.5 4.7 2.8 4.7 5.5 0 2.9-2.4 5.2-5.4 5.2H7.2Z",
  gumdrop: "M12 3.1c1.8 0 3.1 1.7 4.9 5.1l3.6 6.8c1.9 3.6.3 6.6-3.7 6.6H7.2c-4 0-5.6-3-3.7-6.6l3.6-6.8C8.9 4.8 10.2 3.1 12 3.1Z",
  drop: "M10.4 3.4c.7-1 2.2-1 2.9 0 3.8 5.2 7.5 8.9 7.5 12.1 0 3.7-3.4 6.4-8.8 6.4s-8.8-2.7-8.8-6.4c0-3.2 3.7-6.9 7.2-12.1Z",
} as const;

export function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function pickBotSprite(seed: string): BotSpriteVariant {
  if (!seed) return BOT_SPRITES[0]!;
  return BOT_SPRITES[hashSeed(seed) % BOT_SPRITES.length]!;
}

/** The color a Bot's face shows, or nothing for a picture. */
function faceColor(face: string): string | undefined {
  return parseBotMascot(face)?.color ?? BOT_SPRITES.find((sprite) => sprite.id === face)?.color;
}

/** A face for a Bot that has none: the one its ID picks, or the next whose color no other Bot has. */
export function pickFreeBotFace(seed: string, taken: readonly string[]): string {
  const colors = new Set(taken.map(faceColor));
  const first = BOT_SPRITES.indexOf(pickBotSprite(seed));
  const inOrder = [...BOT_SPRITES.slice(first), ...BOT_SPRITES.slice(0, first)];
  return (inOrder.find((sprite) => !colors.has(sprite.color)) ?? inOrder[0]!).id;
}
