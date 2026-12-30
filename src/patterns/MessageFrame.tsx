import type { ComponentProps, ReactNode } from "react";

import { cn } from "../class_names";
import { CompactControls } from "../controls/RowContext";
import { Text } from "../display/Text";
import { Tooltip } from "../overlays/Tooltip";

/**
 * What only shows while a message is in use: hovered, reached with the keyboard, with one of its
 * own menus open, or with its right-click menu open (`active`). It is fully hidden otherwise, and
 * can't be pressed. Every message shows and hides its extras with this and nothing else.
 */
export const messageReveal = cn(
  "[pointer-events:var(--message-extras-press,none)] [opacity:var(--message-extras,0)]",
  "group-hover/message:pointer-events-auto group-hover/message:opacity-100",
  "group-focus-visible/message:pointer-events-auto group-focus-visible/message:opacity-100",
  "group-data-[active]/message:pointer-events-auto group-data-[active]/message:opacity-100",
  "has-[[aria-expanded=true]]:pointer-events-auto has-[[aria-expanded=true]]:opacity-100",
);

/**
 * The element every message is, in any chat: what assistive technology, a chat's search and its
 * "Jump to latest" find it by, and what its `MessageBar` shows and hides with. `ChannelMessage` and
 * `AgentTurn` lay a message out inside it.
 */
export function MessageFrame({
  name,
  outgoing = false,
  active = false,
  className,
  ...props
}: ComponentProps<"div"> & {
  /** Who sent it. */
  name: string;
  /** The reader's own message. */
  outgoing?: boolean;
  /** Its right-click menu is open, so its bar stays. */
  active?: boolean;
}) {
  return (
    <div
      role="article"
      data-message=""
      data-outgoing={outgoing || undefined}
      data-active={active || undefined}
      tabIndex={-1}
      aria-label={`Message from ${name}`}
      className={cn(
        "group/message relative outline-none",
        // Told to `messageReveal` through these: a `group-has-*` there restyles the whole window on every key typed.
        "has-[:focus-visible]:[--message-extras-press:auto] has-[:focus-visible]:[--message-extras:1]",
        className,
      )}
      {...props}
    />
  );
}

/** When a message was sent, with the whole date in its tooltip. A message shows it once. */
export function MessageTime(props: {
  /** As it reads: "Today at 3:45 PM", or only the time for today in an agent's chat. */
  time: string;
  /** The same moment in full, and anything else worth knowing, for its tooltip. */
  timeFull?: string;
  /** The moment as an ISO string. */
  dateTime: string;
}) {
  return (
    <Tooltip content={props.timeFull ?? props.time}>
      <Text
        as="time"
        bare
        size="caption"
        tone="muted"
        dateTime={props.dateTime}
        className="shrink-0"
      >
        {props.time}
      </Text>
    </Tooltip>
  );
}

/**
 * A message's bar: its `MessageTools`, seen only while the message is in use (`messageReveal`).
 * There is no way to keep it shown. `place="corner"` floats it at the message's top right, for a
 * channel's short messages; `place="under"` gives it a line of its own below the message, for an
 * agent's long ones. That line is always kept free, so nothing moves when the bar shows. `time` is
 * the message's `MessageTime`, for a layout with no time of its own.
 */
export function MessageBar({
  place,
  end = false,
  time,
  children,
}: {
  place: "corner" | "under";
  /** Under a message at the right, the tools stand at the right too, after the time. */
  end?: boolean;
  time?: ReactNode;
  /** The message's `MessageTools`. */
  children?: ReactNode;
}) {
  if (!children && !time) return null;
  const corner = place === "corner";
  return (
    <div
      data-slot="message-bar"
      role={children ? "toolbar" : undefined}
      aria-label={children ? "Message actions" : undefined}
      className={cn(
        "flex items-center gap-(--ui-control-gap)",
        messageReveal,
        corner
          ? "absolute -top-3 right-3 z-[var(--stack-raised)] rounded-md bg-charcoal-card p-0.5"
          : "mt-1 h-7 min-w-0 max-w-full",
        !corner && children && (end ? "-mr-1" : "-ml-1"),
      )}
    >
      {end ? null : <CompactControls>{children}</CompactControls>}
      {time ? <span className={cn("flex shrink-0", children && "px-0.5")}>{time}</span> : null}
      {end ? <CompactControls>{children}</CompactControls> : null}
    </div>
  );
}
