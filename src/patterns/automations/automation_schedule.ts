// Adapted from Orca, Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
export type AutomationSchedulePreset =
  "hourly" | "daily" | "weekdays" | "weekly" | "custom";
export interface AutomationScheduleDraft {
  preset: AutomationSchedulePreset;
  time: string;
  dayOfWeek: string;
  customSchedule: string;
}
export function buildAutomationCronSchedule(args: {
  preset: Exclude<AutomationSchedulePreset, "custom">;
  hour: number;
  minute: number;
  dayOfWeek?: number;
}): string {
  const hour = Math.max(0, Math.min(23, Math.floor(args.hour)));
  const minute = Math.max(0, Math.min(59, Math.floor(args.minute)));
  if (args.preset === "hourly") {
    return `${minute} * * * *`;
  }
  if (args.preset === "weekdays") {
    return `${minute} ${hour} * * 1-5`;
  }
  if (args.preset === "weekly") {
    const day = Math.max(0, Math.min(6, Math.floor(args.dayOfWeek ?? 1)));
    return `${minute} ${hour} * * ${day}`;
  }
  return `${minute} ${hour} * * *`;
}

export function parseAutomationTime(value: string): {
  hour: number;
  minute: number;
} {
  const [hour, minute] = value.split(":").map((part) => Number(part));
  return {
    hour: Number.isInteger(hour) && hour >= 0 && hour <= 23 ? hour : 9,
    minute:
      Number.isInteger(minute) && minute >= 0 && minute <= 59 ? minute : 0,
  };
}

export function formatAutomationTimeInput(
  hour: number,
  minute: number,
): string {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

// Misty stores UTC macros, five-field cron and intervals. Preserve custom
// text across preset changes and keep the original macros on rename.
const macros: Record<string, string> = {
  "@hourly": "0 * * * *",
  "@daily": "0 0 * * *",
  "@weekly": "0 0 * * 0",
};

export function automationScheduleDraft(
  value = "@daily",
): AutomationScheduleDraft {
  const raw = value.trim();
  const expression = Object.hasOwn(macros, raw.toLowerCase())
    ? macros[raw.toLowerCase()]!
    : raw;
  const parts = /^(\d{1,2}) (\*|\d{1,2}) \* \* (\*|1-5|[0-6])$/.exec(
    expression,
  );
  if (
    parts &&
    +parts[1]! <= 59 &&
    (parts[2] === "*" ? parts[3] === "*" : +parts[2]! <= 23)
  ) {
    const day = parts[3];
    const preset =
      parts[2] === "*"
        ? "hourly"
        : day === "1-5"
          ? "weekdays"
          : day === "*"
            ? "daily"
            : "weekly";
    return {
      preset,
      time: formatAutomationTimeInput(
        parts[2] === "*" ? 0 : +parts[2]!,
        +parts[1]!,
      ),
      dayOfWeek: preset === "weekly" ? day! : "0",
      customSchedule: "",
    };
  }
  return {
    preset: "custom",
    time: "09:00",
    dayOfWeek: "0",
    customSchedule: raw,
  };
}

export function automationExpression(draft: AutomationScheduleDraft) {
  if (draft.preset === "custom") return draft.customSchedule.trim();
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(draft.time)) return "";
  const cron = buildAutomationCronSchedule({
    preset: draft.preset,
    ...parseAutomationTime(draft.time),
    dayOfWeek: Number(draft.dayOfWeek),
  });
  return Object.keys(macros).find((key) => macros[key] === cron) ?? cron;
}

// Keep the preview aligned with NextScheduleTime in Misty's Space scheduler.
// The server requires both day fields to match and evaluates times in UTC.
function parseField(raw: string, min: number, max: number) {
  const matches = new Set<number>();
  for (const part of raw.split(",")) {
    const parsed = /^(\*|\d+)(?:-(\d+))?(?:\/(\d+))?$/.exec(part);
    if (!parsed || (parsed[1] === "*" && parsed[2])) return;
    const step = Number(parsed[3] ?? 1);
    if (!Number.isSafeInteger(step) || step < 1) return;
    let from = parsed[1] === "*" ? min : Number(parsed[1]);
    if (max === 6 && from === 7 && !parsed[2]) from = 0;
    const to = parsed[1] === "*" ? max : Number(parsed[2] ?? from);
    if (from < min || to > max || from > to) return;
    for (let value = from; value <= to; value += step) matches.add(value);
  }
  return matches;
}

export function nextAutomationTime(
  expression: string,
  from: Date,
): Date | undefined {
  const value = expression.trim().toLowerCase();
  if (!value || value.length > 160 || !Number.isFinite(from.getTime())) return;
  const interval = /^every:(\d+)([smhd])$/.exec(value);
  if (interval) {
    const unit = { s: 1, m: 60, h: 3600, d: 86400 }[interval[2]!]!;
    const seconds = Number(interval[1]) * unit;
    if (seconds <= 0 || seconds > 9223372036) return;
    return new Date(
      (Math.floor(from.getTime() / 1000) + Math.max(10, seconds)) * 1000,
    );
  }
  const fields = (Object.hasOwn(macros, value) ? macros[value]! : value).split(
    /\s+/,
  );
  if (fields.length !== 5) return;
  const minutes = parseField(fields[0]!, 0, 59);
  const hours = parseField(fields[1]!, 0, 23);
  const days = parseField(fields[2]!, 1, 31);
  const months = parseField(fields[3]!, 1, 12);
  const weekdays = parseField(fields[4]!, 0, 6);
  if (!minutes || !hours || !days || !months || !weekdays) return;
  const start = Math.floor(from.getTime() / 60000) * 60000 + 60000;
  const limit = start + 366 * 86400000;
  const date = new Date(start);
  date.setUTCHours(0, 0, 0, 0);
  while (date.getTime() <= limit) {
    if (
      months.has(date.getUTCMonth() + 1) &&
      days.has(date.getUTCDate()) &&
      weekdays.has(date.getUTCDay())
    ) {
      for (let hour = 0; hour < 24; hour++) {
        if (!hours.has(hour)) continue;
        for (let minute = 0; minute < 60; minute++) {
          if (!minutes.has(minute)) continue;
          const at = date.getTime() + (hour * 60 + minute) * 60000;
          if (at >= start && at <= limit) return new Date(at);
        }
      }
    }
    date.setUTCDate(date.getUTCDate() + 1);
  }
}
