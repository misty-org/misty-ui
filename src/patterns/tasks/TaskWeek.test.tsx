import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { TaskWeek, type TaskWeekDay } from "./TaskWeek";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const days: TaskWeekDay[] = [
  { date: "2026-06-08", label: "Mon", number: "8", past: true, tasks: [{ id: "a", taskKey: "WEB-1", title: "Late one" }] },
  {
    date: "2026-06-09",
    label: "Today",
    today: true,
    tasks: [
      { id: "b", taskKey: "WEB-2", title: "First" },
      { id: "c", taskKey: "WEB-3", title: "Second" },
      { id: "d", taskKey: "WEB-4", title: "Third" },
    ],
  },
  { date: "2026-06-10", label: "Wed", number: "10", tasks: [] },
];

it("lists each day's tasks, marks today and opens a task", () => {
  const onOpen = vi.fn();
  render(<TaskWeek days={days} onOpen={onOpen} />);
  const list = screen.getByRole("list", { name: "This week" });
  const items = within(list).getAllByRole("listitem");
  expect(items).toHaveLength(3);
  expect(items[1].getAttribute("aria-current")).toBe("date");
  expect(within(items[0]).getByText("Overdue")).toBeTruthy();
  expect(within(items[1]).getByText("3")).toBeTruthy();
  expect(within(items[1]).getByText("+1 more")).toBeTruthy();
  expect(within(items[1]).queryByRole("button", { name: "WEB-4 Third" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "WEB-2 First" }));
  expect(onOpen).toHaveBeenCalledWith("b");
  fireEvent.click(screen.getByRole("button", { name: "WEB-1 Late one" }));
  expect(onOpen).toHaveBeenLastCalledWith("a");
  expect(within(items[2]).queryAllByRole("button")).toHaveLength(0);
});

it("shows as many cards a day as asked and takes its own name", () => {
  render(<TaskWeek days={days} most={3} label="Week of June 8" onOpen={() => {}} />);
  expect(screen.getByRole("list", { name: "Week of June 8" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "WEB-4 Third" })).toBeTruthy();
  expect(screen.queryByText(/more$/)).toBeNull();
});

it("opens scrolled to today when the strip is too narrow", () => {
  vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(800);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(300);
  vi.spyOn(HTMLElement.prototype, "offsetLeft", "get").mockReturnValue(400);
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(100);
  render(<TaskWeek days={days} onOpen={() => {}} />);
  const strip = screen.getByRole("list").parentElement!;
  expect(strip.scrollLeft).toBe(300);
});
