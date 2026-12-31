import * as React from "react";
import { cn } from "../classNames";
import { formatClock } from "@misty-ui/shared/patterns/calendarPlanModel";
import { Input } from "./Input";

/**
 * Reads a time typed as people write it, "8", "8:30", "830", "8am", "8:30 pm", "14:00", "noon",
 * as "HH:MM", or null when it isn't one. An hour with no half of the day is taken as the one
 * nearer `near` ("HH:MM"), so "2" beside a 1 PM start is 2 PM.
 */
export function parseTimeText(text: string, near?: string): string | null {
  const words = text.trim().toLowerCase().replace(/\./g, "").replace(/\s+/g, "");
  if (words === "noon") return "12:00";
  if (words === "midnight") return "00:00";
  const match = /^(\d{1,2})(?::?(\d{2}))?(a|p|am|pm)?$/.exec(words);
  if (!match) return null;
  let hour = Number(match[1]);
  const minute = Number(match[2] ?? 0);
  const half = match[3]?.[0];
  if (minute > 59 || hour > 23 || (half && (hour < 1 || hour > 12))) return null;
  if (half) hour = (hour % 12) + (half === "p" ? 12 : 0);
  else if (near && hour >= 1 && hour <= 12 && !/^0/.test(words)) {
    const [nearHour = 0, nearMinute = 0] = near.split(":").map(Number);
    const from = nearHour * 60 + nearMinute;
    const morning = (hour % 12) * 60 + minute;
    const evening = morning + 12 * 60;
    hour = (Math.abs(evening - from) < Math.abs(morning - from) ? evening : morning) / 60;
    hour = Math.floor(hour);
  }
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function clockText(value: string) {
  const [hour = 0, minute = 0] = value.split(":").map(Number);
  return formatClock(hour * 60 + minute);
}

export interface TimeFieldProps {
  /** The time as "HH:MM", in 24 hours. */
  value: string;
  /** Called with the new time once it is typed and left, or on Enter. */
  onChange: (value: string) => void;
  /** Its accessible name, "Start time". */
  label: string;
  /** The time a bare hour is read next to, such as the start for an end. Defaults to `value`. */
  near?: string;
  disabled?: boolean;
  /** Layout only. */
  className?: string;
}

/**
 * A time edited where it stands: it reads as the person's locale writes it ("8:30 AM", "08:30"),
 * takes what they type in any usual form (`parseTimeText`) and settles on Enter or on leaving.
 * Escape, or anything that isn't a time, puts the old one back. The arrow keys move it by a
 * quarter of an hour. Only as wide as a time, for a row such as an event's start and end.
 */
export function TimeField({ value, onChange, label, near, disabled, className }: TimeFieldProps) {
  const [typed, setTyped] = React.useState<string | null>(null);
  const settle = (text: string | null) => {
    setTyped(null);
    const next = text === null ? null : parseTimeText(text, near ?? value);
    if (next && next !== value) onChange(next);
  };
  const text = typed ?? clockText(value);
  return (
    <Input
      variant="quiet"
      aria-label={label}
      value={text}
      disabled={disabled}
      spellCheck={false}
      autoComplete="off"
      style={{ width: `calc(${Math.max(4, text.length)}ch + var(--spacing) * 3)` }}
      className={cn("shrink-0 tabular-nums", className)}
      onFocus={(event) => event.currentTarget.select()}
      onChange={(event) => setTyped(event.target.value)}
      onBlur={() => settle(typed)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          settle(typed);
        } else if (event.key === "Escape" && typed !== null) {
          event.preventDefault();
          event.stopPropagation();
          setTyped(null);
        } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
          event.preventDefault();
          const [hour = 0, minute = 0] = (
            (typed !== null && parseTimeText(typed, near ?? value)) ||
            value
          )
            .split(":")
            .map(Number);
          const at = hour * 60 + minute + (event.key === "ArrowUp" ? 15 : -15);
          if (at < 0 || at >= 24 * 60) return;
          setTyped(null);
          onChange(
            `${String(Math.floor(at / 60)).padStart(2, "0")}:${String(at % 60).padStart(2, "0")}`,
          );
        }
      }}
    />
  );
}
