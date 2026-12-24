import { Clock } from "lucide-react";
import { cn } from "../class_names";
import { ChoiceGroup, type ChoiceGroupOption } from "../controls/ChoiceGroup";
import { Field } from "../controls/Field";
import { Input } from "../controls/Input";
import { Label } from "../controls/Label";
import { Stepper } from "../controls/Stepper";
import { TogglePills, type TogglePillOption } from "../controls/TogglePills";
import { Surface } from "../display/Surface";
import { Text } from "../display/Text";

export type AutomationScheduleMode = "interval" | "daily" | "weekdays" | "monthly" | "cron";

export type AutomationIntervalUnit = "minutes" | "hours";

export type AutomationWeekday = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export interface AutomationScheduleValue {
  mode: AutomationScheduleMode;
  /** Interval count used when `mode` is "interval". */
  intervalEvery: number;
  /** Interval unit ("minutes" or "hours") used when `mode` is "interval". */
  intervalUnit: AutomationIntervalUnit;
  /** 24-hour time string ("HH:MM") used for daily, weekdays, and monthly modes. */
  time: string;
  /** Active weekdays used when `mode` is "weekdays". */
  weekdays: readonly AutomationWeekday[];
  /** Day of the month (1 to 31) used when `mode` is "monthly". */
  dayOfMonth: number;
  /** Raw 5-field cron expression used when `mode` is "cron". */
  cron: string;
}

export interface AutomationTimeEditorProps {
  value: AutomationScheduleValue;
  onChange: (next: AutomationScheduleValue) => void;
  /** Timezone displayed alongside the run preview, e.g. "America/Los_Angeles (PST)". */
  timezone: string;
  /** Up to 3 upcoming formatted run times supplied by the caller. */
  nextRuns: readonly string[];
  /** Optional validation error message (for example, an invalid cron expression). */
  error?: string;
  disabled?: boolean;
  label?: string;
  className?: string;
}

const modeOptions: readonly ChoiceGroupOption<AutomationScheduleMode>[] = [
  { value: "interval", label: "Interval" },
  { value: "daily", label: "Daily" },
  { value: "weekdays", label: "Weekdays" },
  { value: "monthly", label: "Monthly" },
  { value: "cron", label: "Cron" },
];

const unitOptions: readonly ChoiceGroupOption<AutomationIntervalUnit>[] = [
  { value: "minutes", label: "Minutes" },
  { value: "hours", label: "Hours" },
];

const weekdayOptions: readonly TogglePillOption[] = [
  { value: "mon", label: "Mon" },
  { value: "tue", label: "Tue" },
  { value: "wed", label: "Wed" },
  { value: "thu", label: "Thu" },
  { value: "fri", label: "Fri" },
  { value: "sat", label: "Sat" },
  { value: "sun", label: "Sun" },
];

/**
 * Shared Bot schedule picker built on `ChoiceGroup`, `TogglePills`, `Stepper`, `Field`, and
 * `Input`. Supports Interval (every N minutes or hours), Daily, Weekdays, Monthly, and raw
 * 5-field Cron modes, alongside the schedule timezone and the next 3 preview run times.
 *
 * ```tsx
 * <AutomationTimeEditor value={schedule} onChange={setSchedule}
 *   timezone="America/Los_Angeles" nextRuns={["Mon 09:00", "Tue 09:00", "Wed 09:00"]} />
 * ```
 */
export function AutomationTimeEditor({
  value,
  onChange,
  timezone,
  nextRuns,
  error,
  disabled = false,
  label = "Schedule",
  className,
}: AutomationTimeEditorProps) {
  const previewRuns = nextRuns.slice(0, 3);

  const update = (patch: Partial<AutomationScheduleValue>) => {
    onChange({ ...value, ...patch });
  };

  const toggleWeekday = (day: string, active: boolean) => {
    const typed = day as AutomationWeekday;
    const next = active
      ? [...value.weekdays.filter((item) => item !== typed), typed]
      : value.weekdays.filter((item) => item !== typed);
    update({ weekdays: next });
  };

  return (
    <Surface
      tone="card"
      edge="hairline"
      radius="xl"
      data-slot="automation-time-editor"
      aria-label={label}
      className={cn("grid min-w-0 gap-4 p-4", className)}
    >
      <div className="grid min-w-0 gap-1.5">
        <Label>Frequency</Label>
        <ChoiceGroup<AutomationScheduleMode>
          label="Schedule frequency"
          track="bare"
          value={value.mode}
          disabled={disabled}
          options={modeOptions}
          onChange={(mode) => update({ mode })}
        />
      </div>

      {value.mode === "interval" ? (
        <div className="flex flex-wrap items-end gap-4" data-schedule-panel="interval">
          <Field label="Repeat every">
            <Stepper
              label="Interval count"
              value={value.intervalEvery}
              min={1}
              max={value.intervalUnit === "minutes" ? 720 : 168}
              disabled={disabled}
              onChange={(intervalEvery) => update({ intervalEvery })}
            />
          </Field>
          <div className="grid gap-1.5">
            <Label>Unit</Label>
            <ChoiceGroup<AutomationIntervalUnit>
              label="Interval unit"
              track="bare"
              value={value.intervalUnit}
              disabled={disabled}
              options={unitOptions}
              onChange={(intervalUnit) => update({ intervalUnit })}
            />
          </div>
        </div>
      ) : null}

      {value.mode === "daily" ? (
        <div className="grid max-w-48 gap-3" data-schedule-panel="daily">
          <Field label="Run time" error={error}>
            <Input
              value={value.time}
              disabled={disabled}
              placeholder="09:00"
              inputMode="numeric"
              onChange={(event) => update({ time: event.target.value })}
            />
          </Field>
        </div>
      ) : null}

      {value.mode === "weekdays" ? (
        <div className="grid gap-3" data-schedule-panel="weekdays">
          <div className="grid gap-1.5">
            <Label>Days</Label>
            <TogglePills
              label="Days of week"
              options={weekdayOptions}
              selected={value.weekdays}
              onToggle={toggleWeekday}
            />
          </div>
          <div className="max-w-48">
            <Field label="Run time" error={error}>
              <Input
                value={value.time}
                disabled={disabled}
                placeholder="09:00"
                inputMode="numeric"
                onChange={(event) => update({ time: event.target.value })}
              />
            </Field>
          </div>
        </div>
      ) : null}

      {value.mode === "monthly" ? (
        <div className="flex flex-wrap items-end gap-4" data-schedule-panel="monthly">
          <Field label="Day of month">
            <Stepper
              label="Day of month"
              value={value.dayOfMonth}
              min={1}
              max={31}
              disabled={disabled}
              onChange={(dayOfMonth) => update({ dayOfMonth })}
            />
          </Field>
          <div className="min-w-36">
            <Field label="Run time" error={error}>
              <Input
                value={value.time}
                disabled={disabled}
                placeholder="09:00"
                inputMode="numeric"
                onChange={(event) => update({ time: event.target.value })}
              />
            </Field>
          </div>
        </div>
      ) : null}

      {value.mode === "cron" ? (
        <div className="grid gap-1.5" data-schedule-panel="cron">
          <Field label="Cron expression" error={error}>
            <Input
              value={value.cron}
              disabled={disabled}
              placeholder="0 9 * * 1-5"
              onChange={(event) => update({ cron: event.target.value })}
            />
          </Field>
          <Text size="meta" tone="muted" wrap>
            Five fields: minute, hour, day of month, month, day of week.
          </Text>
        </div>
      ) : null}

      <Surface
        tone="faint"
        radius="lg"
        data-slot="automation-preview"
        className="grid min-w-0 gap-2 p-3"
      >
        <div className="flex min-w-0 items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5">
            <Clock aria-hidden="true" className="size-(--ui-icon-detail) shrink-0 text-cream-muted" />
            <Text size="meta" tone="muted">
              Timezone
            </Text>
          </span>
          <Text size="meta" weight="medium" tone="bright" full>
            {timezone}
          </Text>
        </div>
        <div className="grid gap-1">
          <Text size="caption" tone="muted" weight="medium">
            Next runs
          </Text>
          {previewRuns.length > 0 ? (
            <ol className="m-0 grid list-none gap-0.5 p-0">
              {previewRuns.map((runTime, index) => (
                <li key={`${runTime}-${index}`}>
                  <Text size="meta" tone="default" className="tabular-nums">
                    {runTime}
                  </Text>
                </li>
              ))}
            </ol>
          ) : (
            <Text size="meta" tone="muted">
              No upcoming runs
            </Text>
          )}
        </div>
      </Surface>
    </Surface>
  );
}
