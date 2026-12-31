import React from "react";
import { TaskTimeline, addDays, dayString } from "../../../desktop/src";

export const meta = {
  name: "TaskTimeline",
  file: "patterns/tasks/TaskTimeline.tsx",
  about: "",
  wide: true,
  order: 22,
};

const today = new Date();
const day = (offset: number) => dayString(addDays(today, offset));

export default function Example() {
  const [from, setFrom] = React.useState(day(-14));
  return (
    <div className="flex h-96">
      <TaskTimeline
        from={from}
        onFromChange={setFrom}
        onOpen={() => undefined}
        onChange={() => undefined}
        items={[
          { id: "1", taskKey: "WEB-12", title: "Launch page", status: "in_progress", start: day(-2), end: day(6) },
          { id: "2", taskKey: "WEB-14", title: "Pricing copy", status: "todo", start: day(3), end: day(5) },
        ]}
      />
    </div>
  );
}
