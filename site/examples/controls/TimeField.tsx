import { useState } from "react";
import { TimeField } from "../../../desktop/src";

export const meta = {
  name: "TimeField",
  file: "controls/TimeField.tsx",
  about: "A time edited where it stands, typed in any usual form.",
  wide: false,
  order: 12,
};

export default function Example() {
  const [time, setTime] = useState("09:30");
  return <TimeField label="Start time" value={time} onChange={setTime} />;
}
