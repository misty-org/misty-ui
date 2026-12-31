import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TaskCalendar, rangeWords, type ScheduledTask } from "./TaskCalendar";

const original = document.elementsFromPoint;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 5, 10, 12));
  document.elementsFromPoint = (x: number) => {
    const day = `2026-06-${String(x).padStart(2, "0")}`;
    const cell = document.querySelector(`[data-calendar-day="${day}"]`);
    return cell ? [document.body, cell] : [];
  };
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  document.elementsFromPoint = original;
});

const items: ScheduledTask[] = [
  { id: "a", taskKey: "WEB-1", title: "Alpha", status: "todo", start: "2026-06-02", end: "2026-06-04" },
  { id: "b", taskKey: "WEB-2", title: "Bravo", status: "done", start: "2026-05-30", end: "2026-06-02" },
  { id: "c", taskKey: "WEB-3", title: "Charlie", status: "todo", start: "2026-06-03", end: "2026-06-03" },
  { id: "d", taskKey: "WEB-4", title: "Delta", status: "in_review", start: "2026-06-03", end: "2026-06-03" },
  {
    id: "e",
    taskKey: "WEB-5",
    title: "Echo",
    status: "todo",
    start: "2026-06-28",
    end: "2026-07-01",
    children: ["Sub one", "Sub two"],
  },
];

function pointer(element: EventTarget, type: string, x: number, button = 0) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: 5, button });
  act(() => element.dispatchEvent(event));
}

const bar = (id: string) => document.querySelector<HTMLElement>(`[data-calendar-task="${id}"]`)!;

it("lays the month out in weeks from the person's first day, each task a bar", () => {
  const onOpen = vi.fn();
  render(<TaskCalendar month="2026-06-01" onMonthChange={() => {}} items={items} onOpen={onOpen} label="Launch" />);
  const grid = screen.getByRole("grid");
  expect(within(grid).getAllByRole("row")).toHaveLength(5);
  const cells = within(grid).getAllByRole("gridcell");
  expect(cells[0].getAttribute("data-calendar-day")).toBe("2026-06-01");
  expect(cells.at(-1)?.getAttribute("data-calendar-day")).toBe("2026-07-05");
  expect(bar("a").textContent).toBe("Alpha");
  fireEvent.click(bar("a"));
  expect(onOpen).toHaveBeenCalledWith("a");
  expect(bar("e").textContent).toBe("Echo");
});

it("starts weeks on Sunday when asked", () => {
  render(<TaskCalendar month="2026-06-15" weekStart={0} onMonthChange={() => {}} items={[]} onOpen={() => {}} />);
  expect(screen.getAllByRole("gridcell")[0].getAttribute("data-calendar-day")).toBe("2026-05-31");
});

it("folds what doesn't fit a week's lanes into +N more, listing that day's tasks", () => {
  const onOpen = vi.fn();
  render(<TaskCalendar month="2026-06-01" lanes={2} onMonthChange={() => {}} items={items} onOpen={onOpen} />);
  const more = screen.getByRole("button", { name: "+1 more" });
  expect(more.closest("[data-calendar-day]")?.getAttribute("data-calendar-day")).toBe("2026-06-03");
  fireEvent.click(more);
  const dialog = screen.getByRole("dialog");
  const listed = within(dialog).getAllByRole("button");
  expect(listed.map((button) => button.textContent)).toEqual(["Alpha", "Charlie", "Delta"]);
  fireEvent.click(listed[2]);
  expect(onOpen).toHaveBeenCalledWith("d");
});

it("stacks each day's tasks as names with their subtasks when wrapping", () => {
  render(<TaskCalendar month="2026-06-01" wrap onMonthChange={() => {}} items={items} onOpen={() => {}} />);
  const day = document.querySelector('[data-calendar-day="2026-06-03"]')!;
  expect(within(day as HTMLElement).getAllByRole("button").map((button) => button.textContent)).toEqual([
    "Alpha",
    "Charlie",
    "Delta",
  ]);
  const last = document.querySelector('[data-calendar-day="2026-06-30"]') as HTMLElement;
  expect(within(last).getByRole("button").textContent).toBe("EchoSub oneSub two");
  expect(screen.queryByText(/more$/)).toBeNull();
});

it("steps months with its arrows and comes back to today", () => {
  const onMonthChange = vi.fn();
  render(<TaskCalendar month="2026-06-01" onMonthChange={onMonthChange} items={[]} onOpen={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
  expect(onMonthChange).toHaveBeenLastCalledWith("2026-05-01");
  fireEvent.click(screen.getByRole("button", { name: "Next month" }));
  expect(onMonthChange).toHaveBeenLastCalledWith("2026-07-01");
  fireEvent.click(screen.getByRole("button", { name: "Today" }));
  expect(onMonthChange).toHaveBeenLastCalledWith("2026-06-10");
});

it("moves a dragged bar by the days it moved, without opening it", () => {
  const onMove = vi.fn();
  const onOpen = vi.fn();
  render(<TaskCalendar month="2026-06-01" onMonthChange={() => {}} items={items} onOpen={onOpen} onMove={onMove} />);
  pointer(bar("a"), "pointerdown", 2);
  pointer(window, "pointermove", 4);
  pointer(window, "pointermove", 12);
  expect(document.querySelector('[data-calendar-day="2026-06-12"]')).toBeTruthy();
  pointer(window, "pointerup", 5);
  fireEvent.click(bar("a"));
  expect(onMove).toHaveBeenCalledExactlyOnceWith("a", 3);
  expect(onOpen).not.toHaveBeenCalled();
  fireEvent.click(bar("a"));
  expect(onOpen).toHaveBeenCalledWith("a");
});

it("leaves a bar where it was when the drag goes nowhere or is cancelled", () => {
  const onMove = vi.fn();
  const onOpen = vi.fn();
  render(<TaskCalendar month="2026-06-01" onMonthChange={() => {}} items={items} onOpen={onOpen} onMove={onMove} />);
  pointer(bar("a"), "pointerdown", 2);
  pointer(window, "pointerup", 2);
  fireEvent.click(bar("a"));
  expect(onOpen).toHaveBeenCalledOnce();
  pointer(bar("a"), "pointerdown", 2);
  pointer(window, "pointermove", 20);
  pointer(window, "pointerup", 2);
  pointer(bar("a"), "pointerdown", 2);
  pointer(window, "pointermove", 20);
  pointer(window, "pointercancel", 20);
  pointer(window, "pointerup", 20);
  pointer(bar("a"), "pointerdown", 2, 2);
  pointer(window, "pointermove", 20);
  pointer(window, "pointerup", 20);
  pointer(bar("e"), "pointerdown", 28);
  pointer(window, "pointermove", 10);
  pointer(window, "pointerup", 10);
  pointer(bar("a"), "pointerdown", 99);
  pointer(window, "pointermove", 10);
  pointer(window, "pointerup", 10);
  expect(onMove).not.toHaveBeenCalled();
});

it("drags nothing without onMove, and lets go of a drag when it goes away", () => {
  const onMove = vi.fn();
  const { rerender, unmount } = render(
    <TaskCalendar month="2026-06-01" onMonthChange={() => {}} items={items} onOpen={() => {}} />,
  );
  pointer(bar("a"), "pointerdown", 2);
  pointer(window, "pointermove", 20);
  pointer(window, "pointerup", 20);
  rerender(<TaskCalendar month="2026-06-01" onMonthChange={() => {}} items={items} onOpen={() => {}} onMove={onMove} />);
  pointer(bar("a"), "pointerdown", 2);
  pointer(window, "pointermove", 20);
  unmount();
  pointer(window, "pointerup", 20);
  expect(onMove).not.toHaveBeenCalled();
});

it("words a task's dates as one day or a range", () => {
  expect(rangeWords({ start: "2026-06-03", end: "2026-06-03" })).not.toContain("–");
  expect(rangeWords({ start: "2026-06-03", end: "2026-06-05" })).toContain("–");
});

it("offers an add-task button on each day cell when onAddDay is provided", () => {
  const onAddDay = vi.fn();
  render(<TaskCalendar month="2026-06-01" onMonthChange={() => {}} items={items} onOpen={() => {}} onAddDay={onAddDay} />);
  const day = document.querySelector('[data-calendar-day="2026-06-10"]') as HTMLElement;
  const add = within(day).getByRole("button", { name: /Add task on/ });
  fireEvent.click(add);
  expect(onAddDay).toHaveBeenCalledWith("2026-06-10");
});
