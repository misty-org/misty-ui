import React from "react";
import { MonthGrid, dayString } from "../../../desktop/src";

export const meta = {
  name: "MonthGrid",
  file: "patterns/DatePicker.tsx",
  about: "",
  wide: false,
  order: 19,
};

function MonthGridDemo() {
  const today = dayString(new Date());
  const [month, setMonth] = React.useState(today);
  const [value, setValue] = React.useState(today);
  return (
    <div className="w-72">
      <MonthGrid label="Due date" month={month} onMonthChange={setMonth} value={value} onPick={setValue} />
    </div>
  );
}

export default function Example() {
  return <MonthGridDemo />;
}
