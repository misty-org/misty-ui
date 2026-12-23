import * as React from "react";

import { Input } from "./Input";

const pad = (value: number) => String(value).padStart(2, "0");

function localText(ms: number, withTime: boolean) {
  const at = new Date(ms);
  const day = `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
  return withTime ? `${day}T${pad(at.getHours())}:${pad(at.getMinutes())}` : day;
}

type DateTimeFieldProps = Omit<
  React.ComponentProps<typeof Input>,
  "type" | "value" | "defaultValue" | "onChange"
> & {
  /** The moment shown, in milliseconds since the epoch; null leaves the field empty. */
  value: number | null;
  /** The moment picked, in this computer's time zone, or null once the field is cleared. */
  onChange: (value: number | null) => void;
  /** Picks a day alone, with no time. */
  dateOnly?: boolean;
};

/**
 * A moment to set, such as when a file was last modified: the framed field with the system's own
 * date and time picker, read and written in this computer's time zone. It takes and gives
 * milliseconds, so a caller never formats a date for it. Not for a day someone plans around, such
 * as a due date: that is a DatePickerMenu. A span of time to filter by is a CollectionFilterMenu's
 * presets.
 *
 * ```tsx
 * <Field label="Modified"><DateTimeField value={modified} onChange={setModified} /></Field>
 * ```
 */
export const DateTimeField = React.forwardRef<HTMLInputElement, DateTimeFieldProps>(
  ({ value, onChange, dateOnly = false, ...props }, ref) => (
    <Input
      ref={ref}
      type={dateOnly ? "date" : "datetime-local"}
      value={value === null ? "" : localText(value, !dateOnly)}
      onChange={(event) => {
        const text = event.target.value;
        if (!text) return onChange(null);
        const parsed = new Date(dateOnly ? `${text}T00:00` : text).getTime();
        onChange(Number.isFinite(parsed) ? parsed : null);
      }}
      {...props}
    />
  ),
);
DateTimeField.displayName = "DateTimeField";
