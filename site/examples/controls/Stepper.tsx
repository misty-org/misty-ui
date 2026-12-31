import { useState } from "react";
import { Field, Stepper } from "../../../desktop/src";

export const meta = {
  name: "Stepper",
  file: "controls/Stepper.tsx",
  about: "Increment and decrement a bounded numeric value in the shared control frame.",
  wide: false,
  order: 29,
};

export default function Example() {
  const [minutes, setMinutes] = useState(15);
  return (
    <Field label="Interval">
      <Stepper label="Interval" value={minutes} min={5} max={120} step={5} unit="min" onChange={setMinutes} />
    </Field>
  );
}
