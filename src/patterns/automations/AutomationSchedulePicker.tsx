// Adapted from Orca AutomationSchedulePicker, AutomationTimeField and
// AutomationCustomCronPanel. MIT, see NOTICE.
import { useEffect, useState } from "react";
import { Field } from "../../controls/Field";
import { Input } from "../../controls/Input";
import { OptionSelect } from "../../controls/OptionSelect";
import { Surface } from "../../display/Surface";
import { Text } from "../../display/Text";
import {
  automationExpression,
  nextAutomationTime,
  type AutomationScheduleDraft,
  type AutomationSchedulePreset,
} from "./automation_schedule";
import {
  automationScheduleTemplates,
  type AutomationTemplate,
} from "./automation_templates";

const options = [
  { value: "hourly", label: "Hourly" },
  { value: "daily", label: "Daily" },
  { value: "weekdays", label: "Weekdays" },
  { value: "weekly", label: "Weekly" },
  { value: "custom", label: "Custom schedule" },
];
const weekdays = Array.from({ length: 7 }, (_, i) => ({
  value: String(i),
  label: new Date(Date.UTC(2023, 0, i + 1)).toLocaleDateString(undefined, {
    weekday: "long",
    timeZone: "UTC",
  }),
}));

/** Start from a reviewable template. The host still owns the channel and computer. */
export function AutomationTemplatePicker({
  onSelect,
  disabled,
}: {
  onSelect(template: AutomationTemplate): void;
  disabled: boolean;
}) {
  return (
    <Field label="Start from a template">
      <OptionSelect
        aria-label="Schedule template"
        value=""
        disabled={disabled}
        placeholder="Choose a template"
        options={automationScheduleTemplates.map(({ id, label }) => ({
          value: id,
          label,
        }))}
        onValueChange={(id) => {
          const template = automationScheduleTemplates.find(
            (item) => item.id === id,
          );
          if (template) onSelect(template);
        }}
      />
    </Field>
  );
}

/** Edit a UTC schedule, showing the next occurrence in the person's time zone. */
// Preserve the number as typed until blur. Replacing the first digit with
// zero-padded text on every keystroke makes a second digit difficult to enter.
function HourlyMinute({
  time,
  disabled,
  onTime,
}: {
  time: string;
  disabled: boolean;
  onTime(time: string): void;
}) {
  const [draft, setDraft] = useState<{ raw: string; time: string }>();
  const raw = draft?.time === time ? draft.raw : time.slice(3);
  const invalid = raw !== "" && !/^(?:[0-5]?\d)$/.test(raw);
  return (
    <Field
      label="Minute of the hour"
      error={invalid ? "Enter a minute from 0 to 59." : undefined}
    >
      <Input
        type="number"
        min={0}
        max={59}
        step={1}
        disabled={disabled}
        aria-label="Minute of the hour"
        aria-invalid={invalid}
        value={raw}
        onChange={(event) => {
          const raw = event.target.value;
          const hour = /^([01]\d|2[0-3]):/.exec(time)?.[1] ?? "00";
          const next =
            hour + ":" + (/^[0-5]?\d$/.test(raw) ? raw.padStart(2, "0") : "");
          setDraft({ raw, time: next });
          onTime(next);
        }}
        onBlur={() => {
          if (!invalid) setDraft(undefined);
        }}
      />
    </Field>
  );
}

// Keep cron values keyed by position even as the user edits an incomplete expression.
const AUTOMATION_CRON_FIELD_IDS = [
  "Minute",
  "Hour",
  "Day",
  "Month",
  "Weekday",
] as const;
function CronFields({ schedule }: { schedule: string }) {
  if (/^(?:every:|@)/i.test(schedule)) return null;
  const fields = schedule.trim().split(/\s+/);
  return (
    <div
      role="group"
      aria-label="Cron fields in UTC"
      className="grid min-w-0 grid-cols-2 gap-1 @sm/timing:grid-cols-5"
    >
      {AUTOMATION_CRON_FIELD_IDS.map((fieldId, index) => (
        <Surface
          key={fieldId}
          tone="well"
          radius="md"
          className="flex min-w-0 flex-col items-center gap-1 px-1.5 py-1"
        >
          <Text size="meta" weight="medium" tone="muted" wrap>
            {fieldId}
          </Text>
          <Text
            size="control"
            className="font-mono [overflow-wrap:anywhere]"
            wrap
          >
            {fields[index] || "—"}
          </Text>
        </Surface>
      ))}
    </div>
  );
}

export function AutomationSchedulePicker({
  value,
  onChange,
  disabled,
  enabled,
}: {
  value: AutomationScheduleDraft;
  onChange(next: AutomationScheduleDraft): void;
  disabled: boolean;
  enabled: boolean;
}) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);
  const expression = automationExpression(value);
  const next = nextAutomationTime(expression, now);
  const hourly = value.preset === "hourly";
  const custom = value.preset === "custom";
  const update = (patch: Partial<AutomationScheduleDraft>) =>
    onChange({ ...value, ...patch });
  return (
    <div className="@container/timing flex min-w-0 flex-col gap-2">
      <div className="grid min-w-0 gap-2 @sm/timing:grid-cols-2">
        <Field label="Repeat">
          <OptionSelect
            aria-label="Repeat"
            value={value.preset}
            options={options}
            disabled={disabled}
            onValueChange={(choice) =>
              update({
                preset: choice as AutomationSchedulePreset,
                customSchedule:
                  choice === "custom" && !value.customSchedule
                    ? expression
                    : value.customSchedule,
              })
            }
          />
        </Field>
        {!custom &&
          (hourly ? (
            <HourlyMinute
              time={value.time}
              disabled={disabled}
              onTime={(time) => update({ time })}
            />
          ) : (
            <Field label="Time in UTC">
              <Input
                aria-label="Time in UTC"
                type="time"
                disabled={disabled}
                value={value.time}
                onChange={(event) => update({ time: event.target.value })}
              />
            </Field>
          ))}
        {value.preset === "weekly" && (
          <Field label="Day of the week">
            <OptionSelect
              aria-label="Day of the week"
              options={weekdays}
              value={value.dayOfWeek}
              disabled={disabled}
              onValueChange={(dayOfWeek) => update({ dayOfWeek })}
            />
          </Field>
        )}
      </div>
      {custom && (
        <Field
          label="Repeat in UTC"
          error={
            expression && !next
              ? "Enter a valid interval or cron expression with a run in the next 366 days."
              : undefined
          }
        >
          <Input
            aria-label="Repeat in UTC"
            aria-invalid={!!expression && !next}
            spellCheck={false}
            className="font-mono"
            disabled={disabled}
            value={value.customSchedule}
            maxLength={160}
            placeholder="0 9 * * 1-5"
            onChange={(event) => update({ customSchedule: event.target.value })}
          />
        </Field>
      )}
      {custom && <CronFields schedule={expression} />}
      {custom && (
        <Text size="meta" tone="muted" wrap>
          Use every:30m for half-hour intervals, or enter a five-field cron
          expression in UTC.
        </Text>
      )}
      {next && (
        <Text size="meta" tone="muted" wrap>
          {enabled ? "Next run" : "If enabled"}{" "}
          {next.toLocaleString(undefined, {
            weekday: "short",
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
            second: expression.startsWith("every:") ? "2-digit" : undefined,
            timeZoneName: "short",
          })}
        </Text>
      )}
    </div>
  );
}
