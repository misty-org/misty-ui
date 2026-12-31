import { useState, type ComponentProps, type ReactNode } from "react";
import { CornerUpLeft, Eye, MessagesSquare, SmilePlus } from "lucide-react";

import { cn } from "../../classNames";
import { Emoji } from "../../display/Emoji";
import { Pressable } from "../../controls/Pressable";
import { IconButton } from "../../controls/IconButton";
import { OverflowFadeText } from "../../layout/OverflowFadeText";
import { RoleName } from "../../display/RoleName";
import { Text } from "../../display/Text";
import { Tooltip } from "../../overlays/Tooltip";
import { MessageBar, MessageFrame, messageReveal, MessageTime } from "../MessageFrame";
import { MentionMark } from "./ChannelLayout";

/**
 * One message in a channel. Its wash sits inset from the list's edges with rounded corners on both
 * sides, short of the scrollbar's gutter (`misty-scrollbar-stable` on the scroller keeps that gutter
 * even while the list doesn't scroll). `grouped` folds it under the sender's previous message: no
 * face or name, its short time in the face's column on hover. `tools` are the message's own buttons
 * (`MessageTools`), in a `MessageBar` at its top right that is seen only while the message is in use;
 * a click never holds the wash. `mentioned` marks a message that names the reader; `editing` washes
 * the one being edited; `pending` dims one still being sent.
 */
export function ChannelMessage({
  avatar,
  name,
  color,
  onOpenSender,
  badge,
  time,
  timeFull,
  dateTime,
  shortTime,
  grouped = false,
  reply,
  tools,
  mentioned = false,
  editing = false,
  pending = false,
  ready = true,
  children,
  after,
  className,
  ...props
}: Omit<ComponentProps<typeof MessageFrame>, "children"> & {
  /** The sender's face at 45px (an Avatar lg, or an agent's mark). Unused when grouped. */
  avatar?: ReactNode;
  /** The sender's highest colored role's color. */
  color?: string;
  /** Opens the sender's profile when their avatar or name is pressed. */
  onOpenSender?: () => void;
  /** A small mark after the name, such as a Badge saying the sender is an agent. */
  badge?: ReactNode;
  /** When it was said, as the header reads it: "Today at 3:45 PM". */
  time: string;
  /** The same moment in full, for its tooltip. */
  timeFull?: string;
  /** The moment as an ISO string, for `<time>`. */
  dateTime: string;
  /** The time alone ("3:45 PM"), shown in the face's column of a grouped message on hover. */
  shortTime?: string;
  grouped?: boolean;
  /** A ChannelReply over the message, when it answers another. */
  reply?: ReactNode;
  /** The message's `MessageTools`. */
  tools?: ReactNode;
  mentioned?: boolean;
  editing?: boolean;
  pending?: boolean;
  /** Defer the entire row, including the sender and spacing, until content is ready. */
  ready?: boolean;
  /** The message's text (ChannelMessageText), or an edit box in its place. */
  children: ReactNode;
  /** What hangs off the text: files, previews, ChannelReactions, a thread's replies. */
  after?: ReactNode;
}) {
  if (!ready) return null;
  return (
    <MessageFrame
      name={name}
      className={cn(
        "mx-2 grid grid-cols-[--spacing(10)_minmax(0,1fr)] gap-x-4 rounded-lg px-3",
        grouped ? "mt-0.5 items-baseline py-1" : "mt-2 py-2 first:mt-0",
        "hover:bg-row-hover focus-visible:bg-row-hover has-[:focus-visible]:bg-row-hover data-[active]:bg-row-hover",
        "has-[[data-slot=message-bar]_[aria-expanded=true]]:bg-row-hover",
        mentioned &&
          "bg-[color-mix(in_srgb,var(--tone-waiting)_8%,transparent)]",
        editing && "bg-row-hover",
        className,
      )}
      {...props}
    >
      {mentioned ? <MentionMark /> : null}
      {reply ? <div className="col-span-2 min-w-0">{reply}</div> : null}
      <div className="flex min-w-0 justify-center">
        {grouped ? (
          <Text
            as="time"
            bare
            size="micro"
            tone="muted"
            dateTime={dateTime}
            className={cn("whitespace-nowrap tabular-nums", messageReveal)}
          >
            {shortTime ?? time}
          </Text>
        ) : onOpenSender ? (
          <Pressable
            type="button"
            aria-label={`View ${name}'s profile`}
            onClick={onOpenSender}
            className="pt-0.5 rounded-full"
          >
            {avatar}
          </Pressable>
        ) : (
          <span className="pt-0.5">{avatar}</span>
        )}
      </div>
      <div className={cn("min-w-0", pending && "opacity-60")}>
        {grouped ? null : (
          <div className="mb-1 flex min-w-0 max-w-full items-center gap-2">
            {onOpenSender ? (
              <Pressable
                type="button"
                onClick={onOpenSender}
                className="min-w-0 shrink text-left hover:underline"
              >
                <OverflowFadeText className="min-w-0 shrink text-body">
                  <RoleName color={color} weight="semibold">
                    {name}
                  </RoleName>
                </OverflowFadeText>
              </Pressable>
            ) : (
              <OverflowFadeText className="min-w-0 shrink text-body">
                <RoleName color={color} weight="semibold">
                  {name}
                </RoleName>
              </OverflowFadeText>
            )}
            {badge}
            <MessageTime time={time} timeFull={timeFull} dateTime={dateTime} />
          </div>
        )}
        {children}
        {after ? (
          <div className="grid min-w-0 max-w-full grid-cols-1 justify-items-start gap-1 pt-1">
            {after}
          </div>
        ) : null}
      </div>
      <MessageBar place="corner">{tools}</MessageBar>
    </MessageFrame>
  );
}

/**
 * A message's text: body type at an easy reading measure (72 characters) and line height, keeping
 * its line breaks and wrapping long words. `jumbo` sets a
 * message of only a few emoji large; `edited` adds the quiet "(edited)" after it,
 * with when in its tooltip.
 */
export function ChannelMessageText(props: {
  children: ReactNode;
  jumbo?: boolean;
  edited?: string;
  failed?: boolean;
}) {
  return (
    <div
      dir="auto"
      className={cn(
        "min-w-0 max-w-[72ch] whitespace-pre-wrap break-words [overflow-wrap:anywhere]",
        props.jumbo ? "text-display leading-snug" : "text-body leading-normal",
        props.failed ? "text-danger" : "text-cream",
      )}
    >
      {props.children}
      {props.edited ? (
        <Tooltip content={props.edited}>
          <Text
            as="span"
            bare
            size="micro"
            tone="muted"
            className="ml-1 inline align-baseline"
          >
            (edited)
          </Text>
        </Tooltip>
      ) : null}
    </div>
  );
}

/**
 * The line over a message that answers another: a bent arrow from the face's column, the
 * original's sender (an 18px face and their name) and one line of what they said, the whole line
 * a button that brings the original into view. `missing` says the original isn't drawn: still
 * further back (`earlier`) or deleted.
 */
export function ChannelReply(props: {
  avatar?: ReactNode;
  name?: string;
  color?: string;
  text?: string;
  missing?: "earlier" | "deleted";
  outgoing?: boolean;
  onOpen(): void;
}) {
  return (
    <div data-outgoing={props.outgoing || undefined} className="flex min-w-0 items-center gap-1.5 pb-0.5 pl-5">
      <Text bare tone="muted" className="flex w-9 shrink-0 justify-end">
        <CornerUpLeft aria-hidden="true" className="-scale-x-100" />
      </Text>
      <Pressable
        type="button"
        onClick={props.onOpen}
        className="flex min-w-0 items-center gap-1.5 text-left text-meta"
      >
        {props.missing ? (
          <Text
            bare
            size="meta"
            tone="muted"
            className="italic hover:text-cream"
          >
            {props.missing === "earlier"
              ? "Show the original message"
              : "The original message was deleted"}
          </Text>
        ) : (
          <>
            {props.avatar}
            <OverflowFadeText className="min-w-0 max-w-1/2 shrink-0">
              <RoleName color={props.color}>
                {`@${props.name ?? ""}`}
              </RoleName>
            </OverflowFadeText>
            <OverflowFadeText className="min-w-0 text-cream-muted hover:text-cream">
              {props.text || "Attachment"}
            </OverflowFadeText>
          </>
        )}
      </Pressable>
    </div>
  );
}

/**
 * The reactions under a message, in a row that wraps: each a ReactionChip, then, for someone who
 * may react, the button that opens the emoji picker (`add`, usually an EmojiPicker's trigger).
 */
export function ChannelReactions(props: {
  children: ReactNode;
  add?: ReactNode;
}) {
  return (
    <div
      className="flex min-w-0 max-w-full flex-wrap items-center gap-1"
      role="group"
      aria-label="Reactions"
    >
      {props.children}
      {props.add}
    </div>
  );
}

/**
 * One reaction: the emoji and how many gave it, pressed (`mine`) when the reader is one of them.
 * Pressing it adds or takes back the reader's own.
 */
export function ReactionChip(props: {
  emoji: string;
  icon?: ReactNode;
  ariaLabel?: string;
  count: number;
  mine?: boolean;
  disabled?: boolean;
  onToggle(): void;
}) {
  const label =
    props.ariaLabel ??
    `${props.emoji}, ${props.count} ${props.count === 1 ? "reaction" : "reactions"}`;
  const chip = (
    <Pressable
      type="button"
      aria-pressed={props.mine === true}
      aria-label={label}
      disabled={props.disabled}
      onClick={props.onToggle}
      className={cn(
        "flex h-(--ui-row-height) items-center gap-(--ui-control-gap) rounded-(--ui-row-radius) px-(--ui-control-inset)",
        props.mine
          ? "bg-control-active text-cream-bright hover:bg-control-hover"
          : "bg-row-hover text-cream hover:bg-control-hover",
      )}
    >
      <span aria-hidden="true" className="flex items-center text-control leading-none">
        {props.icon ?? <Emoji emoji={props.emoji} />}
      </span>
      <span className="text-meta font-medium tabular-nums">{props.count}</span>
    </Pressable>
  );
  if (props.disabled) return chip;
  return (
    <Tooltip
      content={props.mine ? "Remove your reaction" : "Add your reaction"}
    >
      {chip}
    </Tooltip>
  );
}

/** The button after the reactions that opens the emoji picker. Forwards its props to IconButton. */
export function AddReactionButton(
  props: Omit<ComponentProps<typeof IconButton>, "label" | "children">,
) {
  return (
    <IconButton label="Add reaction" size="sm" {...props}>
      <SmilePlus />
    </IconButton>
  );
}

/** How many replies a message's thread has, as a quiet button that opens the thread. */
export function ThreadRepliesButton(props: { count: number; onOpen(): void }) {
  return (
    <Pressable
      type="button"
      wash="control"
      onClick={props.onOpen}
      className="-ml-1 flex h-(--ui-row-height) items-center gap-(--ui-control-gap) rounded-(--ui-row-radius) px-(--ui-row-inset) text-meta font-medium text-cream-bright"
    >
      <MessagesSquare aria-hidden="true" />
      {`${props.count} ${props.count === 1 ? "reply" : "replies"}`}
    </Pressable>
  );
}

/**
 * Inline spoiler text hidden behind a neutral block until pressed or activated from the keyboard.
 * Once revealed, its contents stay readable and links or mentions inside work normally.
 */
export function InlineSpoiler(props: { children: ReactNode }) {
  const [revealed, setRevealed] = useState(false);
  if (revealed) {
    return (
      <span
        data-slot="inline-spoiler"
        data-revealed="true"
        className="rounded-sm bg-control-hover px-1"
      >
        {props.children}
      </span>
    );
  }
  return (
    <Pressable
      type="button"
      data-slot="inline-spoiler"
      aria-label="Reveal spoiler"
      aria-expanded={false}
      onClick={() => setRevealed(true)}
      className="inline-flex max-w-full cursor-pointer items-baseline rounded-sm bg-charcoal-border-strong px-1 align-baseline hover:bg-control-active"
    >
      <span aria-hidden="true" className="pointer-events-none select-none opacity-0">
        {props.children}
      </span>
    </Pressable>
  );
}

/**
 * Obscures a spoiler or sensitive attachment behind a calm blurred surface until pressed.
 * Works for images, videos, audio and file previews in both light and dark themes.
 */
export function SpoilerOverlay(props: {
  active: boolean;
  label?: string;
  children: ReactNode;
  className?: string;
}) {
  const [revealed, setRevealed] = useState(false);
  const hidden = props.active && !revealed;
  const label = props.label ?? "Spoiler";
  if (!hidden) return <>{props.children}</>;
  return (
    <div
      data-slot="spoiler-overlay"
      className={cn(
        "relative inline-block max-w-full overflow-hidden rounded-lg",
        props.className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none select-none blur-xl saturate-50 opacity-50"
      >
        {props.children}
      </div>
      <Pressable
        type="button"
        aria-label={`Show ${label.toLowerCase()}`}
        onClick={() => setRevealed(true)}
        className="absolute inset-0 flex items-center justify-center bg-scrim/60 hover:bg-scrim/50"
      >
        <span className="inline-flex items-center gap-1.5 rounded-full bg-charcoal-card px-3 py-1 text-caption font-medium text-cream-bright hairline-outline">
          <Eye aria-hidden="true" />
          {label}
        </span>
      </Pressable>
    </div>
  );
}

/**
 * A quiet system notice inside a channel's message stream (joined, pinned, renamed, thread or call
 * started). Aligns with regular messages without showing an avatar or action tools.
 */
export function ChannelSystemMessage(props: {
  id?: string;
  icon?: ReactNode;
  text: ReactNode;
  time: string;
  timeFull?: string;
  dateTime: string;
}) {
  return (
    <div
      id={props.id}
      data-slot="channel-system-message"
      className="mx-2 my-1 grid grid-cols-[--spacing(10)_minmax(0,1fr)] items-center gap-x-4 px-3 py-1"
    >
      <div className="flex justify-center text-cream-muted">{props.icon}</div>
      <div className="flex min-w-0 items-baseline justify-between gap-3">
        <Text size="meta" tone="muted" wrap className="min-w-0">
          {props.text}
        </Text>
        <MessageTime time={props.time} timeFull={props.timeFull} dateTime={props.dateTime} />
      </div>
    </div>
  );
}
