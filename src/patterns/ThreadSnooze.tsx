// Adapted from T3 Code's SnoozePresetsSettings and AutoSettleDaysInput.
// MIT © 2026 T3 Tools Inc., 3230a8a3.
import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "../controls/Button";
import { IconButton } from "../controls/IconButton";
import { Input } from "../controls/Input";
import { OptionSelect } from "../controls/OptionSelect";

const days = [
  "today",
  "tomorrow",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;
type Day = (typeof days)[number];
export type ThreadSnoozeSetting =
  { kind: "after"; minutes: number } | { kind: "at"; day: Day; time: string };
const units = { minutes: 1, hours: 60, days: 1440 };
type Unit = keyof typeof units;
const maxMinutes = 30 * 24 * 60;
const maxChoices = 8;
const choices = [
  { value: "after", label: "After" },
  ...days.map((day) => ({
    value: day,
    label: day.charAt(0).toUpperCase() + day.slice(1),
  })),
];

function NumberEdit({
  value,
  limit,
  label,
  disabled,
  onChange,
}: {
  value: number;
  limit: number;
  label: string;
  disabled?: boolean;
  onChange(value: number): void;
}) {
  const [draft, setDraft] = useState<string>();
  const parsed = Number(draft);
  const valid = Number.isInteger(parsed) && parsed > 0 && parsed <= limit;
  function commit() {
    if (draft !== undefined && valid && parsed !== value) onChange(parsed);
    setDraft(undefined);
  }
  return (
    <Input
      aria-label={label}
      className="w-24"
      type="number"
      inputMode="numeric"
      min={1}
      max={limit}
      value={draft ?? String(value)}
      disabled={disabled}
      aria-invalid={draft !== undefined && !valid}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === "Enter") {
          event.preventDefault();
          commit();
        }
        if (event.key === "Escape" && draft !== undefined) {
          event.preventDefault();
          event.stopPropagation();
          setDraft(undefined);
        }
      }}
    />
  );
}

export function ThreadInactivityDays(props: {
  value: number;
  disabled?: boolean;
  onChange(value: number): void;
}) {
  return (
    <NumberEdit
      {...props}
      label="Days of inactivity before auto-settle"
      limit={90}
    />
  );
}

function SnoozeDuration({
  minutes,
  index,
  disabled,
  onChange,
}: {
  minutes: number;
  index: number;
  disabled?: boolean;
  onChange(value: number): void;
}) {
  const [unit, setUnit] = useState<Unit>(() =>
    minutes % 1440 === 0 ? "days" : minutes % 60 === 0 ? "hours" : "minutes",
  );
  const shown = minutes % units[unit] === 0 ? unit : "minutes";
  const amount = minutes / units[shown];
  return (
    <>
      <NumberEdit
        value={amount}
        disabled={disabled}
        limit={maxMinutes / units[shown]}
        label={"Snooze duration " + index}
        onChange={(n) => onChange(n * units[shown])}
      />
      <OptionSelect
        aria-label={"Duration unit " + index}
        className="w-32"
        value={shown}
        disabled={disabled}
        options={Object.keys(units).map((value) => ({
          value,
          label: value.charAt(0).toUpperCase() + value.slice(1),
          disabled: amount * units[value as Unit] > maxMinutes,
        }))}
        onValueChange={(value) => {
          const next = value as Unit;
          setUnit(next);
          onChange(amount * units[next]);
        }}
      />
    </>
  );
}

function SnoozeOption({
  setting,
  index,
  disabled,
  onChange,
  remove,
}: {
  setting: ThreadSnoozeSetting;
  index: number;
  disabled?: boolean;
  onChange(next: ThreadSnoozeSetting): void;
  remove(): void;
}) {
  const [duration, setDuration] = useState(60);
  const [time, setTime] = useState("09:00");
  return (
    <div
      className="flex w-full min-w-0 flex-wrap items-center gap-2"
      role="group"
      aria-label={"Snooze option " + index}
    >
      <OptionSelect
        aria-label={"When to wake " + index}
        className="w-40 max-w-full"
        disabled={disabled}
        value={setting.kind === "after" ? "after" : setting.day}
        options={choices}
        onValueChange={(value) => {
          if (setting.kind === "after") setDuration(setting.minutes);
          else setTime(setting.time);
          onChange(
            value === "after"
              ? { kind: "after", minutes: duration }
              : {
                  kind: "at",
                  day: value as Day,
                  time: setting.kind === "at" ? setting.time : time,
                },
          );
        }}
      />
      {setting.kind === "after" ? (
        <SnoozeDuration
          index={index}
          minutes={setting.minutes}
          disabled={disabled}
          onChange={(minutes) => onChange({ kind: "after", minutes })}
        />
      ) : (
        <Input
          aria-label={"Wake time " + index}
          type="time"
          className="w-36"
          disabled={disabled}
          value={setting.time}
          onChange={(event) => {
            if (event.currentTarget.value)
              onChange({ ...setting, time: event.currentTarget.value });
          }}
        />
      )}
      <IconButton
        label={"Remove snooze option " + index}
        disabled={disabled}
        className="ml-auto"
        onClick={remove}
      >
        <X />
      </IconButton>
    </div>
  );
}

/** Device preference editor. Only the menu is sorted, so changing a wake
 * time does not move a row underneath an active keyboard or pointer. */
export function ThreadSnoozeOptions({
  value,
  onChange,
  defaults,
  disabled,
}: {
  value: readonly ThreadSnoozeSetting[];
  defaults: readonly ThreadSnoozeSetting[];
  disabled?: boolean;
  onChange(value: ThreadSnoozeSetting[]): void;
}) {
  const candidates: ThreadSnoozeSetting[] = [
    ...defaults,
    { kind: "after", minutes: 30 },
    { kind: "at", day: "saturday", time: "09:00" },
    { kind: "after", minutes: 1440 },
  ];
  const next = candidates.find(
    (candidate) =>
      !value.some((item) => JSON.stringify(item) === JSON.stringify(candidate)),
  ) ?? { kind: "after" as const, minutes: 60 };
  return (
    <div className="flex w-full min-w-0 flex-col items-start gap-2">
      {value.map((setting, index) => (
        <SnoozeOption
          key={index}
          setting={setting}
          index={index + 1}
          disabled={disabled}
          onChange={(next) =>
            onChange(value.map((item, i) => (i === index ? next : item)))
          }
          remove={() => onChange(value.filter((_, i) => i !== index))}
        />
      ))}
      <Button
        disabled={disabled || value.length >= maxChoices}
        onClick={() => onChange([...value, next])}
      >
        <Plus />
        Add snooze option
      </Button>
    </div>
  );
}
