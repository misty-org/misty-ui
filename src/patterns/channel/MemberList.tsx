import { Children, useId, type ComponentProps, type ReactNode } from "react";
import { Search, X } from "lucide-react";

import { cn } from "../../class_names";
import { IconButton } from "../../controls/IconButton";
import { Pressable } from "../../controls/Pressable";
import { SearchField } from "../../controls/SearchField";
import { OverflowFadeText } from "../../layout/OverflowFadeText";
import type { AvatarSize } from "../../display/Avatar";
import { RoleName } from "../../display/RoleName";
import { StateMark } from "../../display/StateMark";
import { Text } from "../../display/Text";
import { PaneLoading } from "../../feedback/PaneLoading";

/**
 * Compact header for a `MemberList` column: title, total member count, and an optional filter toggle
 * that reveals an inline search input.
 */
export function MemberListHeader(props: {
  title?: string;
  count?: number;
  searchOpen?: boolean;
  searchValue?: string;
  onSearchOpenChange?: (open: boolean) => void;
  onSearchChange?: (value: string) => void;
  /** Omit the bottom border when the column sits directly under a FramedPage toolbar. */
  borderless?: boolean;
}) {
  const {
    title = "Members",
    count,
    searchOpen = false,
    searchValue = "",
    onSearchOpenChange,
    onSearchChange,
    borderless = false,
  } = props;
  return (
    <div className={cn("shrink-0", !borderless && "border-b border-charcoal-border")}>
      <div
        className={cn(
          "flex items-center justify-between gap-2",
          borderless ? "h-9 px-3" : "h-11 px-3.5",
        )}
      >
        <div className="flex min-w-0 items-center gap-2">
          <Text as="h2" size="control" weight="semibold" tone="bright" className="min-w-0">
            {title}
          </Text>
          {typeof count === "number" ? (
            <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-md bg-charcoal-card px-1.5 text-caption font-medium tabular-nums text-cream-muted">
              {count}
            </span>
          ) : null}
        </div>
        {onSearchOpenChange ? (
          <IconButton
            label={searchOpen ? "Close member filter" : "Filter members"}
            variant="quiet"
            onClick={() => {
              if (searchOpen) onSearchChange?.("");
              onSearchOpenChange(!searchOpen);
            }}
          >
            {searchOpen ? <X /> : <Search />}
          </IconButton>
        ) : null}
      </div>
      {searchOpen && onSearchChange ? (
        <div className="px-2.5 pb-2.5">
          <SearchField
            autoFocus
            aria-label="Filter members"
            placeholder="Find a member"
            value={searchValue}
            onChange={(event) => onSearchChange(event.target.value)}
            onClear={() => onSearchChange("")}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                onSearchChange("");
                onSearchOpenChange?.(false);
              }
            }}
          />
        </div>
      ) : null}
    </div>
  );
}

/**
 * The member list beside a channel's messages, filling the column it is given (a FramedPage's end
 * column), on that column's fill. While its members load (`loading`), it shows `PaneLoading`'s
 * spinner in the column's middle.
 */
export function MemberList(props: {
  label: string;
  /** Optional header rendered above the scrollable member groups. */
  header?: ReactNode;
  /** The members' first load: the spinner in place of the groups. */
  loading?: boolean;
  children?: ReactNode;
}) {
  return (
    <aside aria-label={props.label} className="flex h-full min-h-0 w-full min-w-0 flex-col">
      {props.header}
      <div className="misty-scrollbar-flush misty-scrollbar-stable flex min-h-0 flex-1 flex-col overflow-y-auto px-2.5 py-2.5 pb-4">
        {props.loading ? <PaneLoading label={props.label} /> : props.children}
      </div>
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
      weight="medium"
      tone="muted"
      className="flex min-w-0 items-center gap-1.5 px-1.5 pt-4 pb-1.5 first:pt-1"
    >
      <OverflowFadeText className="min-w-0">{props.title}</OverflowFadeText>
      <span className="shrink-0 tabular-nums opacity-70">{props.count}</span>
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

// Ratios are expressed in the same spacing steps as Avatar. The Workbench
// and Team use different scales, and a nested toolbar can set its own scale.
const dotGeometry: Record<
  PresenceFaceSize,
  { face: number; dot: number; cut: number; inset: number }
> = {
  xs: { face: 5, dot: 1.5, cut: 0.5, inset: 0 },
  sm: { face: 7, dot: 2, cut: 0.5, inset: 0 },
  default: { face: 9, dot: 2.5, cut: 0.5, inset: 0 },
  lg: { face: 10, dot: 3, cut: 0.5, inset: 0 },
  xl: { face: 18, dot: 4.5, cut: 1, inset: 1 },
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
      <rect x="2.2" y="4.35" width="5.6" height="1.3" rx="0.65" fill="black" />
    ) : presence === "invisible" ? (
      <circle cx="5" cy="5" r="3.4" fill="black" />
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
  const percent = (size: number) => `${(size / shape.face) * 100}%`;
  const dot = percent(shape.dot);
  const inset = percent(shape.inset);
  const middle = percent(shape.face - shape.inset - shape.dot / 2);
  const reach = percent(shape.dot / 2 + shape.cut);
  const hole = `radial-gradient(ellipse ${reach} ${reach} at ${middle} ${middle}, transparent 94%, black 100%)`;
  const shown = presence !== "offline";
  return (
    <span data-slot="presence-face" className="relative inline-flex shrink-0">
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
          data-slot="presence-badge"
          className="pointer-events-none absolute rounded-full"
          style={{ right: inset, bottom: inset, width: dot, height: dot }}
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
  faceSize = "sm",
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
  /** Size of the avatar face for the cutout presence dot. Defaults to `sm`. */
  faceSize?: PresenceFaceSize;
  /** A small mark before the line, such as the agent's engine. */
  lineMark?: ReactNode;
  line?: string;
  onOpen?: () => void;
}) {
  const props = { avatar, name, color, presence, faceSize, lineMark, line };
  return (
    <Pressable
      type="button"
      wash="row"
      onClick={onOpen}
      {...rest}
      className={cn(
        "flex min-h-10 w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left",
        presence === "offline" && "opacity-45 hover:opacity-100 data-[state=open]:opacity-100",
        className,
      )}
    >
      {props.presence ? (
        <PresenceFace presence={props.presence} face={props.faceSize}>
          {props.avatar}
        </PresenceFace>
      ) : (
        props.avatar
      )}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-1 text-control font-medium">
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
