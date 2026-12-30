import { AgentLogo } from "../../icons/AgentLogo";
import { hashSeed } from "../../icons/bot_sprites";
import type { OfficeAgent } from "./office_contract";
import { OfficeFigure, OfficeHelper, officeLook, type OfficePose } from "./OfficeFigure";
import { deskArt } from "./office_layout";

export function deskPose(agent: OfficeAgent): OfficePose {
  switch (agent.state) {
    case "needs_you":
      return "ask";
    case "done":
      return "done";
    case "failed":
      return "failed";
    case "offline":
      return "asleep";
    case "idle":
      return "rest";
    default:
      return agent.act ?? "write";
  }
}

function LidMark({ agent, y, quiet }: { agent: OfficeAgent; y: number; quiet?: boolean }) {
  if (agent.bot)
    return (
      <g opacity={quiet ? 0.6 : 1}>
        <rect x="-5" y={y - 4} width="10" height="8" rx="2.6" fill={officeLook(agent).color} />
        <path d={`M-2 ${y - 1}v2M2 ${y - 1}v2`} stroke="#fff" strokeWidth="1.2" strokeLinecap="round" />
      </g>
    );
  if (!agent.engine) return null;
  // The lid is light in both themes, so a logo of one color is always the dark one.
  return (
    <foreignObject x="-7" y={y - 7} width="14" height="14" opacity={quiet ? 0.55 : 1}>
      <span className="flex size-full items-center justify-center [color-scheme:light]">
        <AgentLogo agent={agent.engine} size={13} />
      </span>
    </foreignObject>
  );
}

function OpenLaptop({ agent }: { agent: OfficeAgent }) {
  return (
    <>
      <rect x="-25" y="55" width="50" height="32" rx="4.5" fill="var(--office-lid)" stroke="var(--office-lid-edge)" />
      <LidMark agent={agent} y={71} />
      <rect x="-30" y="86" width="60" height="4.5" rx="2.2" fill="var(--office-lid-edge)" />
    </>
  );
}

function ShutLaptop({ agent }: { agent: OfficeAgent }) {
  return (
    <>
      <rect x="-27" y="69" width="54" height="21" rx="4" fill="var(--office-lid-edge)" />
      <rect x="-27" y="66.5" width="54" height="21" rx="4" fill="var(--office-lid)" stroke="var(--office-lid-edge)" />
      <LidMark agent={agent} y={77} quiet />
    </>
  );
}

export function Mug({ x, y, warm }: { x: number; y: number; warm?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M5 -9h3.2a2.6 2.6 0 0 1 0 5.4H5" stroke="var(--office-mug)" strokeWidth="1.6" />
      <rect x="-5" y="-11" width="10" height="11" rx="2.4" fill="var(--office-mug)" />
      {warm ? (
        <path
          className="office-steam"
          d="M-2 -14q1.6 -2 0 -4M2 -14q1.6 -2 0 -4"
          stroke="var(--office-steam)"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      ) : null}
    </g>
  );
}

export function DeskPlant({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path
        d="M0 -9C-9 -11 -10 -19 -8 -22 -3 -20 0 -15 0 -9ZM0 -9C8 -10 11 -16 9 -20 4 -19 1 -14 0 -9Z"
        fill="var(--office-leaf)"
      />
      <path d="M0 -8C-3 -15 -2 -22 1 -26 4 -21 3 -14 0 -8Z" fill="var(--office-leaf-bright)" />
      <path d="M-6 -10H6L4.6 0H-4.6Z" fill="var(--office-pot)" />
    </g>
  );
}

function Lamp({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="4" cy="-3" rx="17" ry="6" fill="var(--office-light)" opacity=".22" />
      <path d="M-3 -1V-14L5 -23" stroke="var(--office-metal)" strokeWidth="2" />
      <path d="M0 -22L8 -28L14 -18Z" fill="var(--office-metal)" stroke="var(--office-metal)" strokeWidth="2" />
      <circle cx="8.6" cy="-19" r="2.4" fill="var(--office-light)" />
      <rect x="-9" y="-2.5" width="12" height="3" rx="1.5" fill="var(--office-metal)" />
    </g>
  );
}

function Papers({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-10" y="-3.4" width="20" height="3.4" rx="1" fill="var(--office-paper-back)" />
      <rect x="-9" y="-6.4" width="19" height="3.4" rx="1" fill="var(--office-paper)" />
      <rect x="-10" y="-9.4" width="18" height="3.4" rx="1" fill="var(--office-book-1)" />
    </g>
  );
}

const things = [Mug, DeskPlant, Papers, Lamp];

function OwnThing({ agent }: { agent: OfficeAgent }) {
  const seed = hashSeed(agent.id) >>> 5;
  const Thing = things[seed % things.length]!;
  return Thing === Mug ? <Mug x={-55} y={85} warm={agent.state !== "offline"} /> : <Thing x={-55} y={85} />;
}

export function Snores({ x, y }: { x: number; y: number }) {
  return [0, 1, 2].map((index) => (
    <path
      key={index}
      className="office-z"
      style={{ animationDelay: `-${index * 1.4}s` }}
      d={`M${x} ${y}h6l-6 7h6`}
      stroke="var(--office-quiet)"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ));
}

const mostHelpers = 2;

/** A desk with its agent, seen from slightly above. */
export function OfficeDesk({
  agent,
  scale,
  absent,
}: {
  agent: OfficeAgent;
  scale: number;
  /** The agent is still on its way here. */
  absent: boolean;
}) {
  const asleep = agent.state === "offline";
  const open = agent.state === "working" || agent.state === "needs_you";
  const helpers = agent.helpers ?? 0;
  const figure = absent ? null : <OfficeFigure agent={agent} pose={deskPose(agent)} />;
  return (
    <svg
      className="block overflow-visible"
      width={Math.round(deskArt.w * scale)}
      height={Math.round(deskArt.h * scale)}
      viewBox={`${-deskArt.w / 2} 0 ${deskArt.w} ${deskArt.h}`}
      fill="none"
      aria-hidden="true"
    >
      <ellipse cx="0" cy="113" rx="80" ry="8" fill="var(--office-shadow)" />
      <rect x="-29" y="20" width="58" height="58" rx="18" fill="var(--office-chair)" stroke="var(--office-chair-edge)" />
      {asleep ? null : figure}
      <rect x="-76" y="60" width="152" height="38" rx="7" fill="var(--office-desk)" />
      <rect x="-76" y="60" width="152" height="2" rx="1" fill="var(--office-desk-edge)" />
      <path d="M-76 92h152v12a6 6 0 0 1-6 6H-70a6 6 0 0 1-6-6Z" fill="var(--office-desk-front)" />
      {open ? (
        <ellipse
          className={agent.state === "working" ? "office-shine" : undefined}
          cx="0"
          cy="80"
          rx="52"
          ry="11"
          fill={agent.state === "working" ? "var(--tone-working)" : "var(--tone-waiting)"}
          opacity=".22"
        />
      ) : null}
      {scale === 1 ? <OwnThing agent={agent} /> : null}
      {open ? <OpenLaptop agent={agent} /> : <ShutLaptop agent={agent} />}
      {asleep ? (
        <>
          <g transform="translate(0 13)">{figure}</g>
          <Snores x={32} y={24} />
        </>
      ) : null}
      {Array.from({ length: Math.min(helpers, mostHelpers) }, (_, index) => (
        <OfficeHelper key={index} seed={`${agent.id}/${index}`} x={48 + index * 17} y={101} />
      ))}
    </svg>
  );
}

export const helpersBeyond = (agent: OfficeAgent) => Math.max(0, (agent.helpers ?? 0) - mostHelpers);

/** An empty desk with a plus on it. */
export function EmptyDesk() {
  const dashed = { stroke: "var(--office-dash)", strokeWidth: 1.5, strokeDasharray: "4 5" };
  return (
    <svg className="block overflow-visible" width="176" height="92" fill="none" aria-hidden="true">
      <rect x="60" y="8" width="56" height="44" rx="15" {...dashed} />
      <rect x="14" y="40" width="148" height="42" rx="7" fill="var(--office-ghost)" {...dashed} />
      <path d="M88 54v14M81 61h14" stroke="var(--office-ink)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** The owner's mahogany desk with a brass nameplate showing their username while they are away. */
export function ManagerDesk({
  x,
  y,
  ownerName = "You",
}: {
  x: number;
  y: number;
  ownerName?: string;
}) {
  const clean = ownerName.trim() || "You";
  const label = clean.length > 18 ? `${clean.slice(0, 17)}…` : clean;
  const plateW = Math.max(60, Math.min(138, label.length * 6.8 + 20));
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="0" cy="70" rx="92" ry="9" fill="var(--office-shadow)" />
      {/* Empty executive chair behind the desk */}
      <rect
        x="-28"
        y="-16"
        width="56"
        height="46"
        rx="16"
        fill="var(--office-chair)"
        stroke="var(--office-chair-edge)"
      />
      {/* Mahogany desk surface and front apron */}
      <rect x="-86" y="16" width="172" height="40" rx="7" fill="var(--office-manager-desk)" />
      <rect x="-86" y="16" width="172" height="2" rx="1" fill="var(--office-manager-desk-edge)" />
      <path
        d="M-86 48h172v14a6 6 0 0 1-6 6H-80a6 6 0 0 1-6-6Z"
        fill="var(--office-manager-desk-front)"
      />
      {/* Desk accessories */}
      <Lamp x={-62} y={40} />
      <Mug x={58} y={40} warm />
      {/* Closed laptop */}
      <rect x="-26" y="27" width="52" height="20" rx="4" fill="var(--office-lid-edge)" />
      <rect
        x="-26"
        y="24.5"
        width="52"
        height="20"
        rx="4"
        fill="var(--office-lid)"
        stroke="var(--office-lid-edge)"
      />
      {/* Brass nameplate with the user's username */}
      <rect
        x={-plateW / 2}
        y="50.5"
        width={plateW}
        height="15"
        rx="3"
        fill="var(--office-brass)"
      />
      <text
        x="0"
        y="61"
        textAnchor="middle"
        fill="var(--office-brass-ink)"
        fontSize="9.5"
        fontWeight="600"
        letterSpacing="0.02em"
      >
        {label}
      </text>
    </g>
  );
}

/** An agent with nothing to do, sitting in the lounge. */
export function OfficeSitter({
  agent,
  pose,
  absent,
}: {
  agent: OfficeAgent;
  pose: OfficePose;
  absent: boolean;
}) {
  return (
    <svg
      className="block overflow-visible"
      width="120"
      height="104"
      viewBox="-70 0 140 121"
      fill="none"
      aria-hidden="true"
    >
      {absent ? null : <OfficeFigure agent={agent} pose={pose} />}
    </svg>
  );
}
