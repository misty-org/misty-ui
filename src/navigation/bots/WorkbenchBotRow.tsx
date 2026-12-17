// Port of Orca components/bots/BotSidebarRow, BotRow and BotRowActivityLine.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { useSyncExternalStore, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Pressable } from "../../controls/Pressable";
import { StateMark } from "../../display/StateMark";
import { OverflowFadeText } from "../../layout/OverflowFadeText";
import { Tooltip } from "../../overlays/Tooltip";
import { formatShortTimeAgo } from "./short_time_ago";
import "./bot_row.css";

const listeners = new Set<() => void>();
let clock: ReturnType<typeof setInterval> | undefined;
function subscribe(listener: () => void) {
  listeners.add(listener);
  clock ??= setInterval(() => {
    for (const update of listeners) update();
  }, 30000);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      clearInterval(clock);
      clock = undefined;
    }
  };
}
const tick = () => Math.floor(Date.now() / 1000);
function Age({ at }: { at: number }) {
  const now = useSyncExternalStore(subscribe, tick, tick) * 1000;
  return <span data-bot-age="">{formatShortTimeAgo(at, now)}</span>;
}

export type WorkbenchBotRowProps = {
  avatar: ReactNode;
  name: string;
  nameMark?: ReactNode;
  line?: string;
  updatedAt?: number;
  unread?: boolean;
  working?: boolean;
  unavailable?: boolean;
};

/** Non-interactive contents of a Bots row. The owning navigation button supplies
 * its activation and context menu so the same markup works for profiles and sessions. */
export function WorkbenchBotRow({
  avatar,
  name,
  nameMark,
  line,
  updatedAt,
  unread,
  working,
  unavailable,
}: WorkbenchBotRowProps) {
  return (
    <Tooltip content={[name, line].filter(Boolean).join(" — ")} side="right">
      <span
        data-bot-row=""
        data-unread={unread || undefined}
        data-unavailable={unavailable || undefined}
      >
        <span data-bot-avatar="">
          {avatar}
          {(unread || unavailable) && (
            <span data-bot-badge="">
              <StateMark
                kind={unavailable ? "failed" : "unread"}
                label={unavailable ? "Agent unavailable" : "Unread"}
              />
            </span>
          )}
        </span>
        <span data-bot-copy="">
          <span data-bot-heading="">
            <OverflowFadeText data-bot-title="">{name}</OverflowFadeText>
            {nameMark}
            {updatedAt !== undefined && Number.isFinite(updatedAt) && (
              <Age at={updatedAt} />
            )}
          </span>
          {line && <OverflowFadeText data-bot-line="">{line}</OverflowFadeText>}
        </span>
        {working && <StateMark kind="working" label="Working" />}
      </span>
    </Tooltip>
  );
}

export interface WorkbenchBotGroupProps {
  name: string;
  current?: boolean;
  expanded?: boolean;
  onToggle?(): void;
  children: ReactNode;
}

/** A collapsible thread strip separate from the row's own activation target and menus. */
export function WorkbenchBotGroup({
  name,
  current,
  expanded,
  onToggle,
  children,
}: WorkbenchBotGroupProps) {
  return (
    <div data-workbench-bot-group="" data-current={current || undefined}>
      <div className="min-w-0 flex-1">{children}</div>
      {onToggle && (
        <Pressable
          data-bot-fold=""
          aria-label={
            (expanded ? "Collapse" : "Expand") + " threads for " + name
          }
          aria-expanded={expanded}
          onClick={(event) => {
            event.stopPropagation();
            onToggle();
          }}
          onKeyDown={(event) => event.stopPropagation()}
        >
          <ChevronDown className="size-(--ui-icon-detail)" aria-hidden="true" />
        </Pressable>
      )}
    </div>
  );
}
