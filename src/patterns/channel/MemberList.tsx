import { Children, useId, type ComponentProps, type ReactNode } from "react";

import { cn } from "../../class_names";
import { Pressable } from "../../controls/Pressable";
import { OverflowFadeText } from "../../layout/OverflowFadeText";
import type { AvatarSize } from "../../display/Avatar";
import { RoleName } from "../../display/RoleName";
import { StateMark } from "../../display/StateMark";
import { Text } from "../../display/Text";
import { PaneLoading } from "../../feedback/PaneLoading";

/**
 * The member list beside a channel's messages, filling the column it is given (a FramedPage's end
 * column), on that column's fill. While its members load (`loading`), it shows `PaneLoading`'s
 * spinner in the column's middle.
 */
export function MemberList(props: {
  label: string;
  /** The members' first load: the spinner in place of the groups. */
  loading?: boolean;
  children?: ReactNode;
}) {
  return (
    <aside
      aria-label={props.label}
      className="flex h-full min-h-0 w-full min-w-0 flex-col overflow-y-auto px-2 pb-4"
    >
      {props.loading ? <PaneLoading label={props.label} /> : props.children}
    </aside>
  );
}

/** A group's heading: its name, then how many are in it, muted beside it ("Online 3"). */
export function MemberGroupHeading(props: { title: string; count: number }) {
  return (
    <Text
      as="h3"
      bare
      size="caption"
      weight="semibold"
      tone="muted"
      className="flex min-w-0 items-center gap-1 px-2 pt-5 pb-1"
    >
      <OverflowFadeText className="min-w-0">{props.title}</OverflowFadeText>
      <span className="shrink-0 tabular-nums">{props.count}</span>
    </Text>
  );
}

/**
 * How someone shows: `online`, `idle` (no input for a while), `dnd` (do not disturb), `invisible`
 * (the person's own face while they hide) and `offline` are the person's own status; `working`
 * and `waiting` say their agent is at work or waits on them. `offline` draws no dot and dims a
 * member row.
 */
export type MemberPresence =
  | "online"
  | "idle"
  | "dnd"
  | "invisible"
  | "working"
  | "waiting"
  | "offline";

const dotColor: Record<MemberPresence, string> = {
  online: "var(--tone-done)",
  idle: "var(--tone-waiting)",
  dnd: "var(--tone-failed)",
  invisible: "var(--misty-theme-text-muted)",
  working: "var(--tone-working)",
  waiting: "var(--tone-waiting)",
  offline: "transparent",
};

const presenceNames: Record<MemberPresence, string> = {
  online: "Online",
  idle: "Idle",
  dnd: "Do not disturb",
  invisible: "Invisible",
  working: "Working",
  waiting: "Needs them",
  offline: "Offline",
};

/** The size of the face a presence dot sits on: the Avatar's own sizes, except a glyph-sized face, which carries none. */
export type PresenceFaceSize = Exclude<AvatarSize, "glyph">;

const dotGeometry: Record<PresenceFaceSize, { face: number; dot: number; cut: number; inset: number }> = {
  xs: { face: 22.5, dot: 6.75, cut: 2.25, inset: 0 },
  sm: { face: 31.5, dot: 9, cut: 2.25, inset: 0 },
  default: { face: 40.5, dot: 11.25, cut: 2.25, inset: 0 },
  lg: { face: 45, dot: 13.5, cut: 2.25, inset: 0 },
  xl: { face: 81, dot: 20.25, cut: 4.5, inset: 4.5 },
};

/**
 * A status drawn as its own shape as well as its color, so it reads without color: a full dot
 * online (and for an agent at work), a crescent while idle, a bar through it on do not disturb,
 * and a hollow ring while invisible. It fills its box; `PresenceFace` places it on a face and
 * `PresenceDot` stands it alone.
 */
function PresenceShape({ presence }: { presence: MemberPresence }) {
  const mask = useId();
  const color = dotColor[presence];
  const cut =
    presence === "idle" ? (
      <circle cx="2.6" cy="2.6" r="3.6" fill="black" />
    ) : presence === "dnd" ? (
      <rect x="2" y="3.85" width="6" height="2.3" rx="1.15" fill="black" />
    ) : presence === "invisible" ? (
      <circle cx="5" cy="5" r="2.35" fill="black" />
    ) : null;
  return (
    <svg viewBox="0 0 10 10" aria-hidden="true" className="block size-full">
      {cut ? (
        <mask id={mask}>
          <rect width="10" height="10" fill="white" />
          {cut}
        </mask>
      ) : null}
      <circle cx="5" cy="5" r="5" fill={color} mask={cut ? `url(#${mask})` : undefined} />
    </svg>
  );
}

/**
 * A status on its own, where it names a choice rather than a face: before "Online" in the status
 * menu, or the profile card's status row. It sits in the glyph's 18px box, the dot a step smaller,
 * so it lines up with the icons of the rows around it.
 */
export function PresenceDot({ presence }: { presence: MemberPresence }) {
  if (presence === "offline") return null;
  return (
    <span
      role="img"
      aria-label={presenceNames[presence]}
      className="grid size-4 flex-none place-items-center"
    >
      <span className="size-2.5">
        <PresenceShape presence={presence} />
      </span>
    </span>
  );
}

/**
 * Someone's status as a small dot on the corner of their face, wherever a face shows (a member
 * row, a profile, the profile card). The dot grows with the face (`face`, the Avatar's own
 * size), sits inside the face's box at its bottom right, and is cut out of the face by a clear ring
 * rather than painted over it, so it reads on any surface: the sidebar, a row's wash, a banner.
 * Each status has its own shape as well as its color. `offline` draws nothing.
 */
export function PresenceFace({
  presence,
  face = "default",
  children,
}: {
  presence: MemberPresence;
  face?: PresenceFaceSize;
  children: ReactNode;
}) {
  const shape = dotGeometry[face];
  const place = shape.face - shape.dot - shape.inset;
  const middle = place + shape.dot / 2;
  const reach = shape.dot / 2 + shape.cut;
  const hole = `radial-gradient(circle at ${middle}px ${middle}px, transparent ${reach}px, black ${reach + 0.5}px)`;
  const shown = presence !== "offline";
  return (
    <span className="relative inline-flex shrink-0">
      <span
        className="inline-flex"
        style={shown ? { maskImage: hole, WebkitMaskImage: hole } : undefined}
      >
        {children}
      </span>
      {shown ? (
        <span
          role="img"
          aria-label={presenceNames[presence]}
          className="absolute"
          style={{ left: place, top: place, width: shape.dot, height: shape.dot }}
        >
          <PresenceShape presence={presence} />
        </span>
      ) : null}
    </span>
  );
}

/**
 * One person: their face with a presence dot, their name in their role's color, and a quiet
 * second line (what their agent is doing). A member that
 * isn't a person, such as a Space's integration, leaves `presence` out: its face shows bare,
 * with no dot, and the row is never dimmed as an offline person's is.
 */
export function MemberRow({
  avatar,
  name,
  color,
  presence,
  lineMark,
  line,
  onOpen,
  className,
  ...rest
}: Omit<ComponentProps<typeof Pressable>, "children" | "wash"> & {
  avatar: ReactNode;
  name: string;
  color?: string;
  presence?: MemberPresence;
  /** A small mark before the line, such as the agent's engine. */
  lineMark?: ReactNode;
  line?: string;
  onOpen?: () => void;
}) {
  const props = { avatar, name, color, presence, lineMark, line };
  return (
    <Pressable
      type="button"
      wash="row"
      onClick={onOpen}
      {...rest}
      className={cn(
        "flex min-h-10 w-full items-center gap-3 rounded-md px-2 py-1 text-left",
        presence === "offline" && "opacity-30 hover:opacity-100 data-[state=open]:opacity-100",
        className,
      )}
    >
      {props.presence ? (
        <PresenceFace presence={props.presence}>{props.avatar}</PresenceFace>
      ) : (
        props.avatar
      )}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-1 text-control">
          <OverflowFadeText className="min-w-0">
            <RoleName color={props.presence === "offline" ? undefined : props.color}>
              {props.name}
            </RoleName>
          </OverflowFadeText>
        </span>
        {props.line ? (
          <span className="flex min-w-0 items-center gap-1">
            {props.lineMark}
            <OverflowFadeText className="min-w-0 text-meta text-cream-muted">
              {props.line}
            </OverflowFadeText>
          </span>
        ) : null}
      </span>
    </Pressable>
  );
}

/**
 * A member's agents at work in this Space, right under that member's `MemberRow` in the member
 * list: its `MemberAgentRow`s set in beside one straight hairline that runs down from under the
 * member's face (a default-size Avatar, as the member list's are), past every row, ending with the
 * last one, as a `NavBranch` sets a thread under its agent. Only the agents working, waiting on their person or holding results show; with none it
 * draws nothing. Put it right after the member's row.
 */
export function MemberAgents({ children }: { children?: ReactNode }) {
  const rows = Children.toArray(children).filter(Boolean);
  if (!rows.length) return null;
  return (
    <div
      role="group"
      className="ms-6.5 grid gap-0.5 border-s-[length:var(--hairline)] border-charcoal-border ps-1.5"
    >
      {rows}
    </div>
  );
}

/**
 * One of a member's agents in `MemberAgents`: its face (an `AgentFace` at `xs`), its name over a
 * quiet line saying what it is doing now ("Writing the launch plan"), and its state at the row's
 * end as a `StateMark` (working, waiting on its person, or holding results). With `onOpen` the row
 * washes under the pointer and opens the agent; otherwise it only shows.
 */
export function MemberAgentRow({
  face,
  name,
  state,
  doing,
  onOpen,
}: {
  face: ReactNode;
  name: string;
  state: "working" | "waiting" | "results";
  doing?: string;
  onOpen?: () => void;
}) {
  const content = (
    <>
      <span className="inline-flex shrink-0">{face}</span>
      <span className="flex min-w-0 flex-1 flex-col">
        <OverflowFadeText className="min-w-0 text-control">{name}</OverflowFadeText>
        {doing ? (
          <OverflowFadeText className="min-w-0 text-meta text-cream-muted">{doing}</OverflowFadeText>
        ) : null}
      </span>
      <StateMark kind={state} />
    </>
  );
  const rowClass = "flex min-h-9 w-full items-center gap-2 rounded-md px-2 py-1 text-left";
  if (!onOpen) return <div className={rowClass}>{content}</div>;
  return (
    <Pressable type="button" wash="row" onClick={onOpen} className={rowClass}>
      {content}
    </Pressable>
  );
}
