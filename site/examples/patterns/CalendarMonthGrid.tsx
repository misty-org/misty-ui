import { useState } from "react";
import { CalendarMonthGrid } from "../../../desktop/src";

export const meta = {
  name: "CalendarMonthGrid",
  file: "patterns/CalendarMonthGrid.tsx",
  about: "A private calendar's month: six weeks of days with their items a line each, and a count of what doesn't fit.",
  wide: true,
  order: 77,
};

export default function Example() {
  const [selected, setSelected] = useState<string>();
  return (
    <div className="flex h-160 w-full">
      <CalendarMonthGrid
        month="2026-12-01"
        today="2026-12-22"
        selectedId={selected}
        allDayEvents={[
          { id: "all-1", title: "Release freeze", day: "2026-12-24", lastDay: "2026-12-26" },
        ]}
        events={[
          { id: "ev-1", title: "Design sync", day: "2026-12-22", startMinute: 600, endMinute: 660 },
          { id: "ev-2", title: "Team standup", day: "2026-12-23", startMinute: 540, endMinute: 570 },
        ]}
        sessions={[
          {
            id: "sess-1",
            title: "Draft release memo",
            day: "2026-12-22",
            startMinute: 780,
            endMinute: 900,
            actor: "owner",
          },
        ]}
        dueItems={[
          {
            id: "due-1",
            title: "Release sign-off memo",
            dueDay: "2026-12-23",
            dueTimeLabel: "17:00",
          },
        ]}
        onOpenEvent={(event) => setSelected(event.id)}
        onOpenAllDayEvent={(event) => setSelected(event.id)}
        onSelectSession={(session) => setSelected(session.id)}
        onOpenDueItem={(item) => setSelected(item.id)}
      />
    </div>
  );
}
