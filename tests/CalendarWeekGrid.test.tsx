import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CalendarWeekGrid,
  type CalendarDueItem,
  type CalendarMutedEvent,
  type CalendarWorkSession,
} from "../desktop/src";

afterEach(cleanup);

const dueItems: readonly CalendarDueItem[] = [
  {
    id: "due-ok",
    title: "Draft architecture doc",
    dueDay: "2026-12-22",
    dueTimeLabel: "17:00",
    linkLabel: "Design doc",
    href: "#arch-doc",
  },
  {
    id: "due-shortfall",
    title: "Security audit checklist",
    dueDay: "2026-12-24",
    dueTimeLabel: "14:00",
    shortfall: true,
    shortfallMinutes: 90,
    shortfallReason: "Only 30 minutes of usable time remain before deadline.",
  },
];

const events: readonly CalendarMutedEvent[] = [
  {
    id: "event-1",
    title: "Product sync",
    day: "2026-12-22",
    startMinute: 10 * 60,
    endMinute: 11 * 60,
  },
];

const sessions: readonly CalendarWorkSession[] = [
  {
    id: "session-owner",
    title: "Write API summary",
    day: "2026-12-22",
    startMinute: 13 * 60,
    endMinute: 15 * 60,
    actor: "owner",
    attachedPage: { id: "page-api", title: "API notes" },
  },
  {
    id: "session-bot",
    title: "Verify migration script",
    day: "2026-12-23",
    startMinute: 9 * 60,
    endMinute: 11 * 60,
    actor: "bot",
    botName: "Release Bot",
    movedNote: "Moved from Tue 15:00",
    attachedPage: { id: "page-mig", title: "Migration log" },
  },
];

describe("CalendarWeekGrid", () => {
  it("renders 7 days, due strip, usable-hour shading, muted events, sessions, and shortfall callout", () => {
    const onToggleComplete = vi.fn();
    const onMoveSession = vi.fn();
    const onSelectSession = vi.fn();
    const onOpenAttachedPage = vi.fn();
    const onOpenDueItem = vi.fn();
    const onWeekChange = vi.fn();

    render(
      <CalendarWeekGrid
        weekStart="2026-12-21"
        today="2026-12-22"
        dueItems={dueItems}
        events={events}
        sessions={sessions}
        usableHours={{ startHour: 9, endHour: 17 }}
        shadeHours
        startHour={8}
        endHour={19}
        onWeekChange={onWeekChange}
        onOpenDueItem={onOpenDueItem}
        onSelectSession={onSelectSession}
        onToggleSessionComplete={onToggleComplete}
        onMoveSession={onMoveSession}
        onOpenAttachedPage={onOpenAttachedPage}
      />,
    );

    // 7 day columns rendered.
    expect(document.querySelectorAll("[data-calendar-column]").length).toBe(7);

    // Usable vs outside usable hours shading markers.
    expect(document.querySelectorAll('[data-usable="true"]').length).toBeGreaterThan(0);
    expect(document.querySelectorAll('[data-usable="false"]').length).toBeGreaterThan(0);

    // Shortfall callout "What won't fit" rendered with duration badge and reason.
    const shortfall = screen.getByRole("region", { name: "What won't fit" });
    expect(within(shortfall).getByText("Security audit checklist")).toBeTruthy();
    expect(within(shortfall).getByText("1h 30m short")).toBeTruthy();
    expect(
      within(shortfall).getByText("Only 30 minutes of usable time remain before deadline."),
    ).toBeTruthy();

    // All-day due strip displays due items and shortfall marker.
    const dueStrip = document.querySelector('[data-slot="calendar-due-strip"]') as HTMLElement;
    expect(within(dueStrip).getByText("Draft architecture doc")).toBeTruthy();
    expect(within(dueStrip).getByText("Shortfall")).toBeTruthy();

    // Muted event rendered.
    expect(screen.getByText("Product sync")).toBeTruthy();

    // Bot & owner work sessions, moved-session badge, and attached-page pill.
    expect(screen.getByText("Write API summary")).toBeTruthy();
    expect(screen.getByText("Verify migration script")).toBeTruthy();
    expect(screen.getByText("Moved from Tue 15:00")).toBeTruthy();
    expect(screen.getByText("Migration log")).toBeTruthy();

    // Interactive callbacks: complete, select, move, attached page, due item, week navigation.
    fireEvent.click(screen.getByRole("checkbox", { name: "Mark Write API summary complete" }));
    expect(onToggleComplete).toHaveBeenCalledWith("session-owner", true);

    fireEvent.click(screen.getByRole("button", { name: "Move Verify migration script" }));
    expect(onMoveSession).toHaveBeenCalledWith(expect.objectContaining({ id: "session-bot" }));

    fireEvent.click(screen.getByRole("button", { name: "Open Migration log" }));
    expect(onOpenAttachedPage).toHaveBeenCalledWith(
      { id: "page-mig", title: "Migration log" },
      expect.objectContaining({ id: "session-bot" }),
    );

    fireEvent.click(screen.getByText("Write API summary"));
    expect(onSelectSession).toHaveBeenCalledWith(expect.objectContaining({ id: "session-owner" }));

    fireEvent.click(within(shortfall).getByText("Security audit checklist"));
    expect(onOpenDueItem).toHaveBeenCalledWith(expect.objectContaining({ id: "due-shortfall" }));

    fireEvent.click(screen.getByRole("button", { name: "Next week" }));
    expect(onWeekChange).toHaveBeenCalledWith("2026-12-28");
  });

  it("omits the shortfall callout when all due items fit", () => {
    render(
      <CalendarWeekGrid
        weekStart="2026-12-21"
        dueItems={[dueItems[0]]}
        sessions={sessions}
      />,
    );

    expect(screen.queryByRole("region", { name: "What won't fit" })).toBeNull();
  });

  it("draws what takes whole days over the hours, and only the days asked for", () => {
    const onOpenAllDayEvent = vi.fn();
    render(
      <CalendarWeekGrid
        weekStart="2026-12-21"
        days={3}
        dueItems={[]}
        sessions={[]}
        allDayEvents={[
          { id: "all-1", title: "Offsite", day: "2026-12-22", lastDay: "2026-12-23" },
        ]}
        onOpenAllDayEvent={onOpenAllDayEvent}
      />,
    );
    expect(document.querySelectorAll("[data-calendar-column]").length).toBe(3);
    fireEvent.click(screen.getByText("Offsite"));
    expect(onOpenAllDayEvent).toHaveBeenCalledWith(expect.objectContaining({ id: "all-1" }));
  });
});
