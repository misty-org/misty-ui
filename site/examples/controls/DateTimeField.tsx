import { useState } from "react";
import { DateTimeField } from "../../../desktop/src";

export const meta = {
  name: "DateTimeField",
  file: "controls/DateTimeField.tsx",
  about: "A moment, or a day alone, picked with the system's own picker.",
  wide: false,
  order: 11,
};

export default function Example() {
  const [at, setAt] = useState<number | null>(Date.UTC(2026, 10, 30, 9, 30));
  const [day, setDay] = useState<number | null>(null);
  return (
    <div className="grid gap-3">
      <DateTimeField aria-label="Modified" value={at} onChange={setAt} />
      <DateTimeField aria-label="Day" value={day} onChange={setDay} dateOnly />
    </div>
  );
}
