// Orca 298e0587 shared/bots/bot-item-snooze.ts and BotItemSnooze.tsx.
// MIT © 2026 Lovecast Inc. See NOTICE.
import { useState } from "react";
import { AlarmClock, Check, Undo2 } from "lucide-react";
import { Button } from "../../controls/Button";
import { Text } from "../../display/Text";
import { DropdownMenu, DropdownMenuContent } from "../../overlays/DropdownMenu";
import { MenuItem } from "../../overlays/MenuItem";
import { MenuTrigger } from "../../overlays/MenuTrigger";

export type TriageAction = "resolve" | "restore" | { until: number };

function at(day: Date, hour: number): number {
  const time = new Date(day);
  time.setHours(hour, 0, 0, 0);
  return time.getTime();
}

// Resolve wall-clock presets in the reader's time zone, including DST.
// Monday can equal tomorrow or next week's morning, so show it only once.
export function snoozeChoices(now: number) {
  const today = new Date(now);
  const later =
    today.getHours() < 17
      ? { label: "Later today", at: at(today, 18) }
      : {
          label: "In 3 hours",
          at: at(
            today,
            today.getHours() + 3 + (today.getMinutes() > 0 ? 1 : 0),
          ),
        };
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const monday = new Date(today);
  monday.setDate(today.getDate() + ((8 - today.getDay()) % 7 || 7));
  const week = new Date(today);
  week.setDate(today.getDate() + 7);
  const tomorrowAt = at(tomorrow, 9);
  const mondayAt = at(monday, 9);
  const weekAt = at(week, 9);
  return [
    later,
    { label: "Tomorrow", at: tomorrowAt },
    ...(mondayAt === tomorrowAt || mondayAt === weekAt
      ? []
      : [{ label: "Monday", at: mondayAt }]),
    { label: "In a week", at: weekAt },
  ];
}

export function BotItemTriage({
  state,
  until,
  disabled,
  error,
  change,
}: {
  state: "active" | "resolved" | "snoozed";
  until?: number;
  disabled: boolean;
  error: boolean;
  change(action: TriageAction): void;
}) {
  const [now, setNow] = useState(Date.now);
  const when = (time: number) =>
    new Date(time).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  return (
    <div className="flex min-w-0 shrink-0 flex-wrap items-center gap-1">
      <Text size="caption" tone="muted" className="min-w-0 flex-1" wrap>
        {until
          ? "Snoozed until " + when(until)
          : "Only your thread list changes."}
      </Text>
      {state === "active" ? (
        <>
          <DropdownMenu
            onOpenChange={(open) => {
              if (open) setNow(Date.now());
            }}
          >
            <MenuTrigger
              label="Snooze"
              icon={AlarmClock}
              size="sm"
              disabled={disabled}
            />
            <DropdownMenuContent aria-label="Snooze until">
              {snoozeChoices(now).map((preset) => (
                <MenuItem
                  key={preset.at}
                  label={preset.label + " · " + when(preset.at)}
                  onSelect={() => change({ until: preset.at })}
                />
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            icon={Check}
            size="sm"
            disabled={disabled}
            onClick={() => change("resolve")}
          >
            Resolve for me
          </Button>
        </>
      ) : (
        <Button
          icon={Undo2}
          size="sm"
          disabled={disabled}
          onClick={() => change("restore")}
        >
          {state === "resolved" ? "Reopen for me" : "Wake now"}
        </Button>
      )}
      {error && (
        <Text size="caption" wrap role="alert">
          Couldn’t update this item. Refresh the thread list and try again.
        </Text>
      )}
    </div>
  );
}
