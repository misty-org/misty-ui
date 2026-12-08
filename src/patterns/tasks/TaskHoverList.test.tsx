import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TaskHoverList } from "./TaskHoverList";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

const items = [
  { id: "a", label: "Write copy", mark: <span>mark-a</span>, onSelect: vi.fn() },
  { id: "b", label: "Read only" },
];

it("draws the mark alone with nothing to list", () => {
  render(
    <TaskHoverList label="Nothing">
      <span>2/4</span>
    </TaskHoverList>,
  );
  expect(screen.getByText("2/4")).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
});

it("lists its items a moment after the pointer arrives and closes after it leaves", () => {
  render(
    <TaskHoverList items={items} label="2 of 4 subtasks done">
      <span>2/4</span>
    </TaskHoverList>,
  );
  const mark = screen.getByRole("button", { name: "2 of 4 subtasks done" });
  expect(mark.getAttribute("aria-expanded")).toBe("false");
  fireEvent.pointerEnter(mark);
  wait(100);
  expect(screen.queryByText("Write copy")).toBeNull();
  wait(300);
  expect(mark.getAttribute("aria-expanded")).toBe("true");
  const row = screen.getByText("Write copy").closest("button, [role=button]");
  expect(row).toBeTruthy();
  expect(row?.textContent).toContain("mark-a");
  expect(screen.getByText("Read only")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Read only" })).toBeNull();
  expect(document.activeElement).not.toBe(row);
  fireEvent.pointerLeave(mark);
  wait(100);
  fireEvent.pointerEnter(screen.getByText("Read only"));
  wait(200);
  expect(screen.getByText("Read only")).toBeTruthy();
  fireEvent.pointerLeave(screen.getByText("Read only"));
  wait(200);
  expect(mark.getAttribute("aria-expanded")).toBe("false");
});

it("opens from the keyboard, and pressing a row opens what it names", () => {
  const select = vi.fn();
  const onPress = vi.fn();
  render(
    <TaskHoverList items={[{ id: "a", label: "Fix the header", onSelect: select }]} label="1 of 2 subtasks done" onPress={onPress}>
      <span>1/2</span>
    </TaskHoverList>,
  );
  const mark = screen.getByRole("button", { name: "1 of 2 subtasks done" });
  fireEvent.keyDown(mark, { key: "a" });
  expect(mark.getAttribute("aria-expanded")).toBe("false");
  fireEvent.keyDown(mark, { key: "Enter" });
  expect(mark.getAttribute("aria-expanded")).toBe("true");
  fireEvent.click(screen.getByRole("button", { name: "Fix the header" }));
  expect(select).toHaveBeenCalledOnce();
  expect(mark.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(mark);
  expect(onPress).toHaveBeenCalledOnce();
});

it("opens on focus and closes on blur", () => {
  render(
    <TaskHoverList items={items} label="Subtasks">
      <span>1/2</span>
    </TaskHoverList>,
  );
  const mark = screen.getByRole("button", { name: "Subtasks" });
  fireEvent.focus(mark);
  wait(400);
  expect(mark.getAttribute("aria-expanded")).toBe("true");
  fireEvent.blur(mark);
  wait(200);
  expect(mark.getAttribute("aria-expanded")).toBe("false");
});
