import React from "react";
import { TaskCalendar, addDays, dayString } from "../../../desktop/src";

export const meta = {
  name: "TaskCalendar",
  file: "patterns/tasks/TaskCalendar.tsx",
  about: "",
  wide: true,
  order: 21,
};

const today = new Date();
const day = (offset: number) => dayString(addDays(today, offset));

export default function Example() {
  const [month, setMonth] = React.useState(day(0));
  return (
    <div className="flex h-[36rem]">
      <TaskCalendar
        month={month}
        onMonthChange={setMonth}
        onOpen={() => undefined}
        onMove={() => undefined}
        items={[
          { id: "1", taskKey: "WEB-12", title: "Launch page", status: "in_progress", start: day(-2), end: day(3) },
          { id: "2", taskKey: "WEB-14", title: "Pricing copy", status: "todo", start: day(1), end: day(1) },
          { id: "3", taskKey: "WEB-15", title: "Press kit", status: "done", start: day(5), end: day(9) },
        ]}
      />
    </div>
  );
}
