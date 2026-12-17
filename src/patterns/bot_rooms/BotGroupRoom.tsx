// Orca BotGroupPanelHeader, BotGroupReplyPicker, BotGroupMessageList and
// BotGroupTurn. MIT, Copyright (c) 2026 Lovecast Inc.
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  Forward,
  History,
  X,
  MessageSquarePlus,
  Plus,
  Reply,
  Settings2,
  Trash2,
} from "lucide-react";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { OptionSelect } from "../../controls/OptionSelect";
import { Textarea } from "../../controls/Textarea";
import { Text } from "../../display/Text";
import { botGroupAudience } from "./bot-group-mentions";
import type { RoomBot } from "./BotGroupMembersDialog";

export { BotGroupHistoryDialog } from "./BotGroupHistoryDialog";
export { botGroupAudience } from "./bot-group-mentions";

export function BotGroupRoom({
  rooms,
  current,
  disabled,
  onPick,
  onCreate,
  onThread,
  onEdit,
  onDelete,
  children,
  composer,
  scrollKey,
}: {
  rooms: { id: string; name: string }[];
  current?: string;
  disabled: boolean;
  onPick(id: string): void;
  onCreate(): void;
  onThread(): void;
  onEdit(): void;
  onDelete(): void;
  children: ReactNode;
  composer?: ReactNode;
  scrollKey?: string;
}) {
  const log = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [scrollKey]);
  return (
    <section
      aria-label="Bot groups"
      className="flex min-h-0 min-w-0 flex-1 flex-col"
    >
      <div className="flex min-w-0 flex-wrap items-center gap-1 border-b p-2">
        <OptionSelect
          aria-label="Bot groups"
          value={current ?? ""}
          onValueChange={onPick}
          disabled={disabled || !rooms.length}
          className="min-w-0 flex-1"
          options={[
            { label: "Bot groups", value: "" },
            ...rooms.map((room) => ({ label: room.name, value: room.id })),
          ]}
        />
        <IconButton
          label="New bot group"
          disabled={disabled}
          onClick={onCreate}
        >
          <Plus />
        </IconButton>
        {current && (
          <>
            <IconButton
              label="New thread with these bots"
              disabled={disabled}
              onClick={onThread}
            >
              <MessageSquarePlus />
            </IconButton>
            <IconButton
              label="Edit group members"
              disabled={disabled}
              onClick={onEdit}
            >
              <Settings2 />
            </IconButton>
            <IconButton
              label="Delete bot group"
              disabled={disabled}
              onClick={onDelete}
            >
              <Trash2 />
            </IconButton>
          </>
        )}
      </div>
      <div
        ref={log}
        className="misty-scrollbar-stable min-h-0 min-w-0 flex-1 overflow-y-auto"
      >
        <div className="mx-auto flex h-full w-full max-w-3xl flex-col gap-4 px-3 py-4">
          {children}
        </div>
      </div>
      {composer}
    </section>
  );
}

export function BotGroupTurn({
  label,
  avatar,
  detail,
  children,
  onStop,
  onReply,
  onHandoff,
  quotedHistory,
}: {
  label: string;
  avatar?: ReactNode;
  detail?: string;
  children: ReactNode;
  onStop?(): void;
  onReply?(): void;
  onHandoff?(): void;
  quotedHistory?: string;
}) {
  const [showQuote, setShowQuote] = useState(false);
  return (
    <article className="flex min-w-0 shrink-0 flex-col gap-2">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        {avatar}
        <Text size="control" weight="medium">
          {label}
        </Text>
        {detail && (
          <Text size="meta" tone="muted">
            {detail}
          </Text>
        )}
        {quotedHistory && (
          <IconButton
            label={showQuote ? "Hide quoted history" : "Show quoted history"}
            aria-expanded={showQuote}
            onClick={() => setShowQuote(!showQuote)}
          >
            <History />
          </IconButton>
        )}
        {onStop && (
          <Button className="ml-auto" onClick={onStop}>
            Stop
          </Button>
        )}
        {onReply && (
          <IconButton
            className="ml-auto"
            label={"Reply to " + label}
            onClick={onReply}
          >
            <Reply />
          </IconButton>
        )}
        {onHandoff && (
          <IconButton
            label={"Hand off reply from " + label}
            onClick={onHandoff}
          >
            <Forward />
          </IconButton>
        )}
      </div>
      {showQuote && quotedHistory && (
        <Textarea
          readOnly
          aria-label="Quoted history"
          rows={4}
          value={quotedHistory}
          variant="code"
        />
      )}
      {typeof children === "string" ? (
        <Text wrap size="body" className="whitespace-pre-wrap">
          {children}
        </Text>
      ) : (
        children
      )}
    </article>
  );
}

export function BotGroupComposer({
  members,
  mode,
  draft,
  disabled,
  onMode,
  onDraft,
  onRun,
  onStop,
  onHistory,
  history,
}: {
  members: RoomBot[];
  mode: string;
  draft: string;
  disabled: boolean;
  onMode(mode: string): void;
  onDraft(text: string): void;
  onRun(ids: string[]): void;
  onHistory?(): void;
  history?: {
    count: number;
    ids: string[];
    recipients: string;
    remove(): void;
  };
  onStop?(): void;
}) {
  const audience = botGroupAudience(draft, members, mode);
  const targets = members.filter((m) => audience.ids.includes(m.id));
  const issue = members.some((m) => m.unavailable)
    ? "Update the group to remove unavailable bots."
    : draft.trimStart().startsWith("/")
      ? "Write a request without a slash command."
      : audience.error ||
        (history &&
        (history.ids.length !== audience.ids.length ||
          audience.ids.some((id) => !history.ids.includes(id)))
          ? "Review or remove the history before changing recipients."
          : undefined);
  const ready =
    !!draft.trim() && !issue && targets.length > 0 && !disabled && !onStop;
  return (
    <div className="mx-auto grid w-full min-w-0 max-w-3xl shrink-0 gap-2 p-3">
      <Text wrap size="meta" tone={issue ? "changed" : "muted"} role="status">
        {issue ||
          (targets.length
            ? "To " + targets.map((bot) => bot.name).join(", ")
            : "Mention a bot with @name or @everyone.")}
      </Text>
      {history && (
        <div className="flex min-w-0 items-center gap-1">
          <Button
            variant="quiet"
            disabled={disabled}
            onClick={onHistory}
            className="min-w-0"
          >
            <History />
            <Text size="meta">
              {history.count} quoted for {history.recipients}
            </Text>
          </Button>
          <IconButton
            label="Remove quoted history"
            onClick={history.remove}
            disabled={disabled}
          >
            <X />
          </IconButton>
        </div>
      )}
      <Textarea
        variant="code"
        aria-label="Local group request"
        placeholder="Ask your bots"
        rows={2}
        className="max-h-40 whitespace-pre-wrap font-sans"
        value={draft}
        disabled={disabled}
        onChange={(e) => onDraft(e.target.value)}
        onKeyDown={(e) => {
          if (
            ready &&
            e.key === "Enter" &&
            (e.metaKey || e.ctrlKey) &&
            !e.nativeEvent.isComposing
          ) {
            e.preventDefault();
            onRun(audience.ids);
          }
        }}
      />
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <OptionSelect
          aria-label="Who replies"
          value={mode}
          disabled={disabled || !!onStop}
          options={[
            ...members.map((bot) => ({
              value: "bot:" + bot.id,
              label: bot.name,
              disabled: bot.unavailable,
            })),
            { value: "all", label: "All bots" },
            { value: "mentions", label: "Only when mentioned" },
          ]}
          className="min-w-0 flex-1"
          onValueChange={onMode}
        />
        {onHistory && !history && !onStop && (
          <IconButton
            label="Include group history"
            disabled={disabled || members.some((member) => member.unavailable)}
            onClick={onHistory}
          >
            <History />
          </IconButton>
        )}
        {onStop ? (
          <Button onClick={onStop}>Stop all</Button>
        ) : (
          <Button
            variant="primary"
            disabled={!ready}
            onClick={() => onRun(audience.ids)}
          >
            Run locally
          </Button>
        )}
      </div>
      <Text wrap size="caption" tone="muted">
        Only your request and selected quotes go to the local CLIs and their
        providers. No Team posts.
      </Text>
    </div>
  );
}
