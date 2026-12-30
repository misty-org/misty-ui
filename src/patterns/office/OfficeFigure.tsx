import type { CSSProperties } from "react";
import {
  BOT_MASCOT_COLORS,
  BOT_MASCOT_SHAPES,
  BOT_SHAPE_PATHS,
  BOT_SPRITES,
  hashSeed,
  parseBotMascot,
  type BotMascotAccessory,
  type BotMascotEyewear,
  type BotMascotShape,
} from "../../icons/bot_sprites";
import { MascotAccessory, MascotEyewear } from "../../icons/BotWear";
import type { OfficeAgent } from "./office_contract";

/** What a figure does with its body and its eyes. It has no arms or legs: that is all there is. */
export type OfficePose =
  | "write"
  | "read"
  | "run"
  | "ask"
  | "done"
  | "failed"
  | "rest"
  | "around"
  | "doze"
  | "asleep"
  | "go";

interface Look {
  shape: BotMascotShape;
  color: string;
  eyewear: BotMascotEyewear;
  accessory: BotMascotAccessory;
  picture?: string;
}

// Near-black would be lost on the dark floor, so nobody is given it. A Bot may still choose it.
const ink = "#151618";
const colors = BOT_MASCOT_COLORS.filter((color) => color !== ink);

export function officeLook({ id, face }: Pick<OfficeAgent, "id" | "face">): Look {
  const chosen = parseBotMascot(face);
  if (chosen) return chosen;
  const sprite = face ? BOT_SPRITES.find((item) => item.id === face) : undefined;
  const seed = hashSeed(id);
  return {
    shape: sprite?.shape ?? BOT_MASCOT_SHAPES[seed % BOT_MASCOT_SHAPES.length]!,
    color: sprite?.color ?? colors[(seed >>> 8) % colors.length]!,
    eyewear: "none",
    accessory: "none",
    ...(face?.startsWith("data:image/") ? { picture: face } : {}),
  };
}

/** The left eye of each shape: its middle, then its size. The right one mirrors it. */
const eyeOf: Record<BotMascotShape, [number, number, number, number]> = {
  pillow: [9.3, 11.6, 1.8, 2.1],
  orb: [9.4, 11.2, 1.45, 2.6],
  squircle: [9.4, 11.6, 1.45, 2.6],
  cloud: [9.6, 12.6, 1.35, 2.4],
  gumdrop: [9.7, 12.6, 1.35, 2.3],
  drop: [9.6, 12.8, 1.45, 2.1],
};

const gaze: Partial<Record<OfficePose, string>> = {
  write: "office-screen",
  read: "office-lines",
  run: "office-watch",
  rest: "office-glance",
  around: "office-glance",
};
const lowered: Partial<Record<OfficePose, [number, number]>> = {
  write: [0.9, 0.86],
  read: [1.1, 0.78],
  ask: [-0.5, 1],
  doze: [0.9, 0.4],
  failed: [1.2, 0.6],
};
const movement: Record<OfficePose, string> = {
  write: "office-write",
  read: "office-read",
  run: "office-sway",
  ask: "office-ask",
  done: "office-sway",
  failed: "office-breathe",
  rest: "office-breathe",
  around: "office-breathe",
  doze: "office-breathe",
  asleep: "office-sleep",
  go: "",
};

function Shape({ shape, color }: Pick<Look, "shape" | "color">) {
  const edge = color === ink ? { stroke: "rgba(255,255,255,0.22)", strokeWidth: 1.25 } : undefined;
  if (shape === "orb") return <circle cx="12" cy="12" r="9.6" fill={color} {...edge} />;
  if (shape === "pillow")
    return <rect x="3.1" y="2.7" width="17.8" height="18.6" rx="6.2" fill={color} {...edge} />;
  return <path d={BOT_SHAPE_PATHS[shape]} fill={color} {...edge} />;
}

function Eyes({ shape, pose, delay }: { shape: BotMascotShape; pose: OfficePose; delay: CSSProperties }) {
  const [x, y, rx, ry] = eyeOf[shape];
  const right = 24 - x;
  const arcs = (at: number, bend: number) =>
    `M${x - 1.8} ${at}q1.8 ${bend} 3.6 0M${right - 1.8} ${at}q1.8 ${bend} 3.6 0`;
  if (pose === "asleep")
    return (
      <path d={arcs(y + 1.6, 1.6)} stroke="#fff" strokeWidth="1.1" strokeLinecap="round" opacity=".85" />
    );
  if (pose === "done")
    return <path d={arcs(y + 0.8, -2.8)} stroke="#fff" strokeWidth="1.35" strokeLinecap="round" />;
  const [down, open] = lowered[pose] ?? [0, 1];
  return (
    <g className={gaze[pose]} style={delay}>
      <g className="office-blink" style={delay}>
        <ellipse cx={x} cy={y + down} rx={rx} ry={ry * open} fill="#fff" />
        <ellipse cx={right} cy={y + down} rx={rx} ry={ry * open} fill="#fff" />
      </g>
    </g>
  );
}

/** One agent's figure, 72 wide, standing on y 70 with its middle at x 0. */
export function OfficeFigure({ agent, pose }: { agent: OfficeAgent; pose: OfficePose }) {
  const look = officeLook(agent);
  // Two agents doing the same never move as one.
  const delay = { animationDelay: `-${(hashSeed(agent.id) % 50) / 10}s` };
  return (
    <g transform="translate(-36 -1) scale(3)">
      <g className={movement[pose]} style={delay}>
        {look.picture ? (
          <foreignObject x="2.5" y="2.5" width="19" height="19">
            <img src={look.picture} alt="" draggable={false} className="size-full rounded-[4px] object-cover" />
          </foreignObject>
        ) : (
          <>
            <Shape {...look} />
            <Eyes shape={look.shape} pose={pose} delay={delay} />
            <MascotEyewear eyewear={look.eyewear} />
            <MascotAccessory accessory={look.accessory} ink="var(--office-ink)" />
          </>
        )}
      </g>
    </g>
  );
}

/** A helper, small enough to stand beside a desk. */
export function OfficeHelper({ seed, x, y }: { seed: string; x: number; y: number }) {
  const look = officeLook({ id: seed });
  const delay = { animationDelay: `-${(hashSeed(seed) % 50) / 10}s` };
  return (
    <g transform={`translate(${x} ${y}) scale(0.8)`}>
      <g className="office-write" style={delay}>
        <Shape {...look} />
        <Eyes shape={look.shape} pose="write" delay={delay} />
      </g>
    </g>
  );
}
