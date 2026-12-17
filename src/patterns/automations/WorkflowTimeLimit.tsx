import { Field } from "../../controls/Field";
import { OptionSelect } from "../../controls/OptionSelect";
import { Text } from "../../display/Text";

function period(ms: number) {
  const minutes = ms / 60_000;
  if (Number.isInteger(minutes))
    return minutes === 1 ? "1 minute" : minutes + " minutes";
  return ms === 1000 ? "1 second" : ms / 1000 + " seconds";
}

export function WorkflowTimeLimit({ milliseconds }: { milliseconds?: number }) {
  if (!milliseconds) return null;
  return (
    <Text size="meta" tone="muted" wrap>
      Stop after {period(milliseconds)}
    </Text>
  );
}

export function WorkflowTimeLimitPicker({
  step,
  value,
  disabled,
  onChange,
}: {
  step: number;
  value?: number;
  disabled: boolean;
  onChange: (ms?: number) => void;
}) {
  const label = "Time limit for step " + step;
  return (
    <Field label={label}>
      <OptionSelect
        aria-label={label}
        value={String(value ?? 0)}
        disabled={disabled}
        onValueChange={(next) =>
          onChange(next === "0" ? undefined : Number(next))
        }
        options={[0, 60_000, 300_000, 900_000, 1_800_000, 3_600_000].map(
          (ms) => ({
            value: String(ms),
            label: ms ? period(ms) : "No time limit",
          }),
        )}
      />
    </Field>
  );
}
