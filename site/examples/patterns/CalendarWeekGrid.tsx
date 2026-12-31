import { useState } from "react";
import {
  CalendarWeekGrid,
  type CalendarAllDayEvent,
  type CalendarDueItem,
  type CalendarMutedEvent,
  type CalendarWorkSession,
} from "../../../desktop/src";

export const meta = {
  name: "CalendarWeekGrid",
  file: "patterns/CalendarWeekGrid.tsx",
  about: "A private calendar's days side by side over the hours: what takes whole days on top, tinted events, work sessions that can be checked off, the time it is now, and what won't fit.",
  wide: true,
  order: 76,
};

const DUE_ITEMS: readonly CalendarDueItem[] = [
  {
    id: "due-1",
    title: "Release sign-off memo",
    dueDay: "2026-12-23",
    dueTimeLabel: "17:00",
    linkLabel: "Space doc",
    href: "#release-memo",
  },
  {
    id: "due-2",
    title: "Quarterly security review",
    dueDay: "2026-12-24",
    dueTimeLabel: "14:00",
    shortfall: true,
    shortfallMinutes: 90,
    shortfallReason: "Only 30 minutes of usable time remain before the deadline.",
  },
];

const ALL_DAY: readonly CalendarAllDayEvent[] = [
  { id: "all-1", title: "Release freeze", day: "2026-12-24", lastDay: "2026-12-26" },
];

const EVENTS: readonly CalendarMutedEvent[] = [
  {
    id: "ev-1",
    title: "Design sync",
    day: "2026-12-22",
    startMinute: 10 * 60,
    endMinute: 11 * 60,
    calendarName: "Work",
  },
  {
    id: "ev-2",
    title: "Team standup",
    day: "2026-12-23",
    startMinute: 9 * 60,
    endMinute: 9 * 60 + 30,
    calendarName: "Work",
  },
];

const INITIAL_SESSIONS: readonly CalendarWorkSession[] = [
  {
    id: "sess-1",
    title: "Draft release memo",
    day: "2026-12-22",
    startMinute: 13 * 60,
    endMinute: 15 * 60,
    actor: "owner",
    attachedPage: { id: "page-1", title: "Release memo" },
  },
  {
    id: "sess-2",
    title: "Compile changelog diffs",
    day: "2026-12-23",
    startMinute: 10 * 60,
    endMinute: 12 * 60,
    actor: "bot",
    botName: "Release Bot",
    movedNote: "Moved from Tue 15:00",
    attachedPage: { id: "page-2", title: "Changelog draft" },
  },
];

export default function Example() {
  const [weekStart, setWeekStart] = useState("2026-12-21");
  const [sessions, setSessions] = useState<readonly CalendarWorkSession[]>(INITIAL_SESSIONS);

  return (
    <div className="w-full">
      <CalendarWeekGrid
        weekStart={weekStart}
        onWeekChange={setWeekStart}
        today="2026-12-22"
        dueItems={DUE_ITEMS}
        allDayEvents={ALL_DAY}
        events={EVENTS}
        sessions={sessions}
        usableHours={{ startHour: 9, endHour: 18 }}
        shadeHours
        startHour={8}
        endHour={19}
        onToggleSessionComplete={(id, completed) =>
          setSessions((prev) =>
            prev.map((session) => (session.id === id ? { ...session, completed } : session)),
          )
        }
        onMoveSession={() => undefined}
      />
    </div>
  );
}
