import { useId, useMemo, type ReactNode } from "react";
import { ArrowDown, MoreHorizontal, type LucideIcon } from "lucide-react";

import { cn } from "../../class_names";
import { BackButton } from "../../controls/BackButton";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { ActionBar, renderIcon, type ActionBarItem } from "../../layout/ActionBar";
import { FramedBar } from "../../layout/FramedBar";
import { ToolbarDivider } from "../../layout/Separator";
import { OverflowFadeText } from "../../layout/OverflowFadeText";
import { Text } from "../../display/Text";
import { PlaceholderIcon } from "../../icons/PlaceholderIcon";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "../../overlays/DropdownMenu";
import { reorderIds, usePointerReorder } from "../../hooks/use_pointer_reorder";
import { createUiMemory } from "../../lib/ui_memory";
import { useTouch } from "../../lib/FormFactor";
import { useStack } from "../../navigation/StackNavigator";

const barOrder = createUiMemory<string[]>({
  scope: "channel-bar",
  limit: 1,
  normalize: (stored) =>
    Array.isArray(stored) && stored.every((id) => typeof id === "string")
      ? (stored as string[])
      : undefined,
});
const barOrderKey = "actions";

function ordered(items: ReadonlyArray<ActionBarItem>, saved: string[] | undefined) {
  if (!saved?.length) return items;
  const rank = (item: ActionBarItem) => {
    const at = saved.indexOf(item.id);
    return at < 0 ? Number.POSITIVE_INFINITY : at;
  };
  return [...items]
    .map((item, index) => ({ item, index }))
    .sort((a, b) => rank(a.item) - rank(b.item) || a.index - b.index)
    .map(({ item }) => item);
}

function draggable(item: ActionBarItem): ActionBarItem {
  const draw = item.render;
  return {
    ...item,
    render: (mode) => (
      <div className="flex" data-reorder-item={item.id} data-reorder-handle="">
        {draw ? draw(mode) : null}
      </div>
    ),
  };
}

/** A header action drawn as its icon alone, muted until it is a toggle that is on. */
function iconOnly(item: ActionBarItem): ActionBarItem {
  if (item.render) return item;
  return {
    ...item,
    render: () => (
      <IconButton
        label={item.label}
        shortcut={item.shortcut}
        variant="quiet"
        disabled={item.disabled}
        aria-pressed={item.pressed}
        className={item.pressed ? "text-cream-bright" : "text-cream-muted"}
        onClick={item.onSelect}
      >
        {renderIcon(item.icon)}
      </IconButton>
    ),
  };
}

/**
 * The open chat's own bar, for a Space channel or a direct conversation: its icon (or face) and
 * name, an open `thread` after it ("Scout – Pricing audit"), an optional topic, then
 * its controls. It is a FramedBar (54px, one gutter, no fill or line of its own), so it goes in a
 * FramedPage's `toolbar`, across the whole page: the side column (members, a person's profile, a
 * thread, or a side panel) starts under it, as Discord's member list sits under
 * its channel's bar. Each pane draws its own, so a split never loses a chat's controls. `actions`
 * are every control that may fold, one set in one order for every conversation:
 * Threads, Notifications, Pinned and Members (a chat's calls before them), then
 * Activity and Toolkit, then a ⋯ of the rest, icons only with the label as the tooltip; `end` is
 * what stays last and never folds, the message search. The name fades first; then the actions
 * give way into a ⋯ menu, lowest priority first. It never wraps. The person drags the icons into
 * their own order (or moves one with ⌥⇧ and an arrow); the order is kept for the device and is the
 * same in every chat. On a touch screen, where the chat is a page of a `StackNavigator`, the bar
 * leads with Back whenever there is a page under it, and its icons stay where they are. A chat the
 * sidebar already places (a Build thread) shows its name, a ⋯ right after it (`menu`) of what can be
 * done to it, and as `actions` only the icons that open a panel beside it.
 */
export function ChannelHeader(props: {
  /** In-row conversation navigation, such as the page's tabs, in place of the static title. */
  navigation?: ReactNode;
  icon?: LucideIcon;
  /** An agent's face for its chat, in place of an icon. */
  leading?: ReactNode;
  name: string;
  /**
   * The open thread of an agent's chat, after the name as "Name – Thread": the dash muted, the
   * thread's name in the default text, fading first when room runs out.
   */
  thread?: string;
  topic?: string;
  /** What can be done to the chat, as menu rows behind a ⋯ right after its name. What opens a panel stays in `actions`. */
  menu?: ReactNode;
  /** The chat's icon buttons, which fold into ⋯ as room runs out; a toggle that is on is `pressed`. */
  actions?: ReadonlyArray<ActionBarItem>;
  /** Accessible name of the actions toolbar. Default "Chat actions". */
  actionsLabel?: string;
  /** Always shown at the end, after the actions, and never folds: the message search. */
  end?: ReactNode;
}) {
  const Icon = props.icon;
  const touch = useTouch();
  const stack = useStack();
  const back = touch && stack?.canGoBack ? stack : null;
  const saved = barOrder.useEntry(barOrderKey);
  const actions = useMemo(
    () => (props.actions ? ordered(props.actions, saved).map(iconOnly).map(draggable) : []),
    [props.actions, saved],
  );
  const ids = actions.map((item) => item.id);
  const move = (id: string, target: string, after: boolean) =>
    barOrder.set(barOrderKey, reorderIds(ids, [id], target, after));
  const reorder = usePointerReorder({
    scope: useId(),
    axis: "x",
    getDrag: (id) => ({ id, label: actions.find((item) => item.id === id)?.label ?? id }),
    onDrop: (drag, target, after) => move(drag.id, target, after),
    onKeyboardMove: (id, direction) => {
      const neighbour = ids[ids.indexOf(id) + direction];
      if (neighbour) move(id, neighbour, direction === 1);
    },
  });
  return (
    <header className="min-w-0">
      <FramedBar
        // A tab brings a box of its own, so it sits as far in as it does from the bar's top.
        className={props.navigation ? "pl-(--ui-bar-inset)" : undefined}
        start={
          <>
            {back ? <BackButton onClick={back.pop} /> : null}
            {props.navigation
              ? null
              : (props.leading ??
                (Icon ? (
                  <Text bare tone="muted" className="flex shrink-0">
                    <Icon aria-hidden="true" />
                  </Text>
                ) : null))}
            {props.navigation ?? (
              <>
                <Text
                  as="h1"
                  size="control"
                  weight="semibold"
                  tone="bright"
                  full
                  className={
                    props.menu
                      ? "min-w-0 shrink"
                      : props.topic || props.thread
                        ? "min-w-0 shrink sm:shrink-0"
                        : "min-w-0 sm:min-w-32 flex-1"
                  }
                >
                  {props.name}
                </Text>
                {props.thread ? (
                  <>
                    <Text bare size="control" tone="muted" aria-hidden="true" className="shrink-0">
                      –
                    </Text>
                    <OverflowFadeText
                      className={cn("min-w-0 text-control text-cream", props.topic ? "shrink" : "flex-1")}
                    >
                      {props.thread}
                    </OverflowFadeText>
                  </>
                ) : null}
                {props.topic ? (
                  <>
                    <ToolbarDivider />
                    <OverflowFadeText className="min-w-0 flex-1 text-meta text-cream-muted">
                      {props.topic}
                    </OverflowFadeText>
                  </>
                ) : null}
              </>
            )}
            {props.menu ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <IconButton label={`${props.name} actions`} variant="quiet" className="text-cream-muted">
                    <MoreHorizontal />
                  </IconButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">{props.menu}</DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </>
        }
      >
        {props.actions?.length || props.end ? (
          <div className="flex shrink-0 items-center gap-1">
            {actions.length ? (
              <div {...(touch ? {} : reorder)} className="flex min-w-0">
                <ActionBar
                  label={props.actionsLabel ?? "Chat actions"}
                  width="content"
                  items={actions}
                />
              </div>
            ) : null}
            {props.end}
          </div>
        ) : null}
      </FramedBar>
    </header>
  );
}

/**
 * The top of a conversation's history, once the very first message is in view: its icon, bare and
 * large (a PlaceholderIcon), a welcome and where this conversation begins. A Workspace or Bot
 * conversation opens the same way with its `mark` (such as a `lg` AgentFace or `size-10` BotIcon) and name as the title,
 * and may offer a few buttons under the line (`actions`). Every welcome is centered, the icon or face over its title as every profile's is.
 */
export function ChannelWelcome(props: {
  icon?: LucideIcon;
  /** An agent's face for its chat, in place of the icon. */
  mark?: ReactNode;
  title: string;
  line: ReactNode;
  /** A few secondary or quiet Buttons under the line, at the default size. */
  actions?: ReactNode;
}) {
  const Icon = props.icon;
  return (
    <div className="flex flex-col items-center gap-1 pt-4 pb-4 text-center">
      {props.mark ? (
        <span className="mb-2 flex">{props.mark}</span>
      ) : Icon ? (
        <span className="mb-2 flex">
          <PlaceholderIcon icon={Icon} />
        </span>
      ) : null}
      <Text as="h2" size="display" weight="semibold" tone="bright" wrap>
        {props.title}
      </Text>
      <Text as="p" size="body" tone="muted" wrap className="max-w-prose">
        {props.line}
      </Text>
      {props.actions ? (
        <div className="mt-3 flex items-center justify-center gap-2">
          {props.actions}
        </div>
      ) : null}
    </div>
  );
}

/**
 * A line across the history with a label in it: a day (`date`), or where the messages the
 * person hasn't read begin (`new`): a quiet "New" in the muted text on the strong edge's line, so
 * it marks the place without shouting.
 */
export function ChannelDivider(props: { label?: string; kind?: "date" | "new" }) {
  const isNew = props.kind === "new";
  const line = cn("h-px flex-1", isNew ? "bg-charcoal-border-strong" : "bg-charcoal-border");
  return (
    <div
      role="separator"
      aria-label={isNew ? `New messages${props.label ? `, ${props.label}` : ""}` : props.label}
      className="mt-6 mb-2 flex items-center gap-2 first:mt-0"
    >
      <span className={line} />
      {props.label ? (
        <Text bare size="caption" weight="medium" tone="muted">
          {props.label}
        </Text>
      ) : null}
      {props.label || !isNew ? <span className={line} /> : null}
      {isNew ? (
        <Text bare size="caption" weight="medium" tone="muted">
          New
        </Text>
      ) : null}
    </div>
  );
}

/** Keep the live region mounted and give active typing a solid background over scrolling messages. */
export function TypingLine(props: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      data-slot="typing-line"
      className="mb-1 flex h-5 shrink-0 items-center px-2"
    >
      {props.label ? (
        <span className="flex h-full min-w-0 items-center gap-1.5 rounded-full bg-composer px-2">
          <span aria-hidden="true" className="flex shrink-0 gap-0.5">
            {[0, 1, 2].map((dot) => (
              <span
                key={dot}
                className="size-1 animate-[misty-dot-blink_1.1s_ease-in-out_infinite] rounded-full bg-cream-muted"
                style={{ animationDelay: `${dot * 160}ms` }}
              />
            ))}
          </span>
          <OverflowFadeText className="min-w-0 text-caption text-cream-muted">
            {props.label}
          </OverflowFadeText>
        </span>
      ) : null}
    </div>
  );
}

/**
 * That messages arrived below while the person was reading further up: a small
 * centered pill at the foot of the chat, "3 new messages" as a solid secondary button with no
 * outline, and no line across the chat. Pressing it brings the newest message into view. In a `ComposerDock` it sits in the
 * clear strip above the typing row and takes no room of its own. Show it only while there are
 * new messages below and the person is not at the bottom; with `count` 0 it draws nothing. The
 * count is words, never a badge. With `away` (scrolled well above the newest message) and no new
 * messages it reads "Jump to latest" instead, so anyone reading further up can get back down in
 * one press. It pops up into place as it appears, then gives two small hops every few seconds,
 * pointing down at where it leads; it holds still under the pointer and with reduced motion.
 */
export function NewMessagesLine(props: { count: number; away?: boolean; onPress(): void }) {
  if (props.count <= 0 && !props.away) return null;
  const label =
    props.count > 0
      ? `${props.count} new ${props.count === 1 ? "message" : "messages"}`
      : "Jump to latest";
  return (
    <div
      data-slot="new-messages-line"
      className="pointer-events-none flex h-6 shrink-0 items-center justify-center animate-[misty-pop-up_0.28s_ease-out] motion-reduce:animate-none"
    >
      <span className="pointer-events-auto rounded-md bg-(--color-pane) animate-[misty-hop_2.4s_0.6s_infinite] hover:animate-none motion-reduce:animate-none">
        <Button variant="secondary" size="sm" icon={ArrowDown} onClick={props.onPress}>
          {label}
        </Button>
      </span>
    </div>
  );
}

/**
 * The mark on a message that mentions the person reading it, by name or by a role they hold: a
 * thin bar down its left edge, in the waiting tone. The message is the positioning box.
 */
export function MentionMark() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-[var(--tone-waiting)]"
    />
  );
}
