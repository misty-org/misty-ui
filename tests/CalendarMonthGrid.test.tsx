import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { CalendarMonthGrid } from "../desktop/src";

afterEach(cleanup);

it("counts what doesn't fit in a day and opens an item it shows", () => {
  const onOpenEvent = vi.fn();
  render(
    <CalendarMonthGrid
      month="2026-12-01"
      today="2026-12-22"
      events={Array.from({ length: 6 }, (_, index) => ({
        id: `ev-${index}`,
        title: `Call ${index}`,
        day: "2026-12-22" as const,
        startMinute: 540 + index * 60,
        endMinute: 570 + index * 60,
      }))}
      onOpenEvent={onOpenEvent}
      onOpenDay={() => {}}
    />,
  );
  expect(screen.getByText(/^\d more$/)).toBeTruthy();
  fireEvent.click(screen.getByText("Call 0"));
  expect(onOpenEvent).toHaveBeenCalledWith(expect.objectContaining({ id: "ev-0" }));
});
