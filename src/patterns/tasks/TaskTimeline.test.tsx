import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import type { ScheduledTask } from "./TaskCalendar";
import { TaskTimeline } from "./TaskTimeline";

beforeAll(() => {
  Element.prototype.scrollIntoView ??= () => undefined;
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 5, 10, 12));
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 910, 40));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const items: ScheduledTask[] = [
  { id: "a", taskKey: "WEB-1", title: "Alpha", status: "todo", start: "2026-06-03", end: "2026-06-10", assignee: <span>Ana</span> },
  { id: "b", taskKey: "WEB-2", title: "Bravo", status: "done", start: "2026-06-05", end: "2026-06-05", detail: "Jun 5, Sam" },
  { id: "c", taskKey: "WEB-3", title: "Charlie", status: "todo", start: "2026-10-01", end: "2026-10-05" },
];

function pointer(element: EventTarget, type: string, x: number, button = 0) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: 5, button });
  act(() => element.dispatchEvent(event));
}

const barOf = (title: string) => screen.getByRole("button", { name: `${title}: open or drag to move` });

function drag(target: HTMLElement, from: number, to: number) {
  pointer(target, "pointerdown", from);
  pointer(window, "pointermove", from + 2);
  pointer(window, "pointermove", to);
  pointer(window, "pointerup", to);
}

it("lists the tasks down its rail in date order and opens them", () => {
  const onOpen = vi.fn();
  render(<TaskTimeline items={[...items].reverse()} from="2026-06-01" onFromChange={() => {}} onOpen={onOpen} />);
  const rail = screen.getAllByRole("button").filter((button) => /WEB-\d/.test(button.textContent ?? ""));
  expect(rail.map((button) => button.textContent?.slice(0, 5))).toEqual(["WEB-1", "WEB-2", "WEB-3"]);
  expect(rail[1].textContent).toContain("Jun 5, Sam");
  expect(screen.getByText("Ana")).toBeTruthy();
  fireEvent.click(rail[0]);
  expect(onOpen).toHaveBeenCalledWith("a");
  expect(screen.getByRole("img", { name: "Done" })).toBeTruthy();
});

it("opens a bar from the keyboard", () => {
  const onOpen = vi.fn();
  render(<TaskTimeline items={items} from="2026-06-01" onFromChange={() => {}} onOpen={onOpen} />);
  fireEvent.keyDown(barOf("Alpha"), { key: "Enter" });
  fireEvent.keyDown(barOf("Alpha"), { key: " " });
  fireEvent.keyDown(barOf("Alpha"), { key: "a" });
  expect(onOpen).toHaveBeenCalledTimes(2);
});

it("offers Show dates for a task out of view, moving the timeline there", () => {
  const onFromChange = vi.fn();
  render(<TaskTimeline items={items} from="2026-06-01" onFromChange={onFromChange} onOpen={() => {}} />);
  expect(screen.queryByRole("button", { name: "Charlie: open or drag to move" })).toBeNull();
  const show = screen.getAllByRole("button", { name: "Show dates" });
  expect(show).toHaveLength(1);
  fireEvent.click(show[0]);
  expect(onFromChange).toHaveBeenCalledWith("2026-09-24");
});

it("steps 91 days either way, and Today is only offered while today is out of view", () => {
  const onFromChange = vi.fn();
  const { rerender } = render(
    <TaskTimeline items={[]} from="2026-06-01" onFromChange={onFromChange} onOpen={() => {}} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Previous period" }));
  expect(onFromChange).toHaveBeenLastCalledWith("2026-03-02");
  fireEvent.click(screen.getByRole("button", { name: "Next period" }));
  expect(onFromChange).toHaveBeenLastCalledWith("2026-08-31");
  expect((screen.getByRole("button", { name: "Today" }) as HTMLButtonElement).disabled).toBe(true);
  rerender(<TaskTimeline items={[]} from="2026-09-01" onFromChange={onFromChange} onOpen={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: "Today" }));
  expect(onFromChange).toHaveBeenLastCalledWith("2026-05-27");
});

it("picks the first day from the range's date picker", () => {
  const onFromChange = vi.fn();
  render(<TaskTimeline items={[]} from="2026-06-01" onFromChange={onFromChange} onOpen={() => {}} />);
  const range = screen.getAllByRole("button").find((button) => button.textContent?.includes("–"))!;
  fireEvent.click(range);
  fireEvent.click(screen.getByRole("option", { name: /^Tomorrow/ }));
  expect(onFromChange).toHaveBeenCalledWith("2026-06-11");
  expect(screen.queryByRole("option", { name: /^Tomorrow/ })).toBeNull();
});

it("moves a dragged bar's dates by the days it moved", () => {
  const onChange = vi.fn();
  const onOpen = vi.fn();
  render(<TaskTimeline items={items} from="2026-06-01" onFromChange={() => {}} onOpen={onOpen} onChange={onChange} />);
  drag(barOf("Alpha"), 100, 150);
  expect(onChange).toHaveBeenCalledExactlyOnceWith("a", "2026-06-08", "2026-06-15");
  expect(onOpen).not.toHaveBeenCalled();
});

it("moves one end with its handle, never past the other", () => {
  const onChange = vi.fn();
  render(<TaskTimeline items={items} from="2026-06-01" onFromChange={() => {}} onOpen={() => {}} onChange={onChange} />);
  const start = () => screen.getByLabelText("Move the start date");
  const end = () => screen.getByLabelText("Move the due date");
  drag(start(), 100, 120);
  expect(onChange).toHaveBeenLastCalledWith("a", "2026-06-05", "2026-06-10");
  drag(start(), 100, 300);
  expect(onChange).toHaveBeenLastCalledWith("a", "2026-06-10", "2026-06-10");
  drag(end(), 100, 130);
  expect(onChange).toHaveBeenLastCalledWith("a", "2026-06-03", "2026-06-13");
  drag(end(), 300, 0);
  expect(onChange).toHaveBeenLastCalledWith("a", "2026-06-03", "2026-06-03");
  expect(screen.getAllByLabelText("Move the start date")).toHaveLength(1);
});

it("opens a pressed bar, and leaves dates alone when a drag ends where it began or is cancelled", () => {
  const onChange = vi.fn();
  const onOpen = vi.fn();
  render(<TaskTimeline items={items} from="2026-06-01" onFromChange={() => {}} onOpen={onOpen} onChange={onChange} />);
  pointer(barOf("Alpha"), "pointerdown", 100);
  pointer(window, "pointerup", 100);
  expect(onOpen).toHaveBeenCalledExactlyOnceWith("a");
  pointer(screen.getByLabelText("Move the start date"), "pointerdown", 100);
  pointer(window, "pointerup", 100);
  expect(onOpen).toHaveBeenCalledOnce();
  drag(barOf("Alpha"), 100, 100);
  pointer(barOf("Alpha"), "pointerdown", 100);
  pointer(window, "pointermove", 200);
  pointer(window, "pointercancel", 200);
  pointer(window, "pointerup", 200);
  pointer(barOf("Alpha"), "pointerdown", 100, 2);
  pointer(window, "pointermove", 200);
  pointer(window, "pointerup", 200);
  expect(onChange).not.toHaveBeenCalled();
});

it("opens a bar on press when its dates can't be changed", () => {
  const onOpen = vi.fn();
  render(<TaskTimeline items={items} from="2026-06-01" onFromChange={() => {}} onOpen={onOpen} />);
  expect(screen.queryByLabelText("Move the start date")).toBeNull();
  pointer(barOf("Alpha"), "pointerdown", 100);
  expect(onOpen).toHaveBeenCalledWith("a");
});

it("lets go of a drag when it goes away", () => {
  const onChange = vi.fn();
  const { unmount } = render(
    <TaskTimeline items={items} from="2026-06-01" onFromChange={() => {}} onOpen={() => {}} onChange={onChange} />,
  );
  pointer(barOf("Alpha"), "pointerdown", 100);
  pointer(window, "pointermove", 200);
  unmount();
  pointer(window, "pointerup", 200);
  expect(onChange).not.toHaveBeenCalled();
});

it("renders a vertical Today hairline, external labels for narrow bars, and zoom controls", () => {
  render(<TaskTimeline items={items} from="2026-06-01" onFromChange={() => {}} onOpen={() => {}} />);
  expect(document.querySelectorAll('[data-slot="timeline-today-line"]').length).toBeGreaterThan(0);
  const externalLabels = [...document.querySelectorAll('[data-slot="timeline-bar-label"]')].map(
    (node) => node.textContent,
  );
  expect(externalLabels).toContain("Bravo");
  fireEvent.click(screen.getByRole("radio", { name: "Week" }));
  expect(screen.getByRole("radio", { name: "Week" }).getAttribute("aria-checked")).toBe("true");
});
