import { TaskWeek, type TaskWeekDay } from "../../../src";

export const meta = {
  name: "TaskWeek",
  file: "patterns/tasks/TaskWeek.tsx",
  about: "A week of the person's tasks around today, as a home opens.",
  wide: true,
  order: 45,
};

const days: TaskWeekDay[] = [
  { date: "2026-11-27", label: "Fri", number: "27", past: true, tasks: [] },
  {
    date: "2026-11-28",
    label: "Sat",
    number: "28",
    past: true,
    tasks: [{ id: "a", taskKey: "SCR-8", title: "Put the stapler in jelly" }],
  },
  { date: "2026-11-29", label: "Sun", number: "29", past: true, tasks: [] },
  { date: "2026-11-30", label: "Today", today: true, tasks: [] },
  {
    date: "2026-12-01",
    label: "Tue",
    number: "1",
    tasks: [{ id: "b", taskKey: "TLM-3", title: "Review the villain's monologue" }],
  },
  { date: "2026-12-02", label: "Wed", number: "2", tasks: [] },
  {
    date: "2026-12-03",
    label: "Thu",
    number: "3",
    tasks: [{ id: "c", taskKey: "SCR-5", title: "Review the beet farm expenses" }],
  },
];

export default function Example() {
  return <TaskWeek days={days} onOpen={() => undefined} />;
}
