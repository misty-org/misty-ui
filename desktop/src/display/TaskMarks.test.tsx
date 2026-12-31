import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import {
  PriorityMark,
  TaskStatusMark,
  UnassignedFace,
  taskPriorities,
  taskPriorityName,
  taskStatusName,
  taskStatuses,
} from "./TaskMarks";

afterEach(cleanup);

it("lists statuses and priorities in their order with their own words", () => {
  expect(taskStatuses.map(taskStatusName)).toEqual([
    "Triage",
    "Backlog",
    "Todo",
    "In progress",
    "In review",
    "Done",
    "Canceled",
  ]);
  expect(taskPriorities.map(taskPriorityName)).toEqual(["Urgent", "High", "Medium", "Low", "No priority"]);
});

it.each(taskStatuses)("names the %s status mark", (status) => {
  render(<TaskStatusMark status={status} />);
  expect(screen.getByRole("img", { name: taskStatusName(status) }).getAttribute("data-value")).toBe(status);
});

it.each(taskPriorities)("names the %s priority mark", (priority) => {
  render(<PriorityMark priority={priority} />);
  expect(screen.getByRole("img", { name: taskPriorityName(priority) }).getAttribute("data-value")).toBe(priority);
});

it("takes a caller's label, and hides a bare mark from assistive technology", () => {
  render(
    <>
      <TaskStatusMark status="todo" label="Ready" />
      <PriorityMark priority="high" bare />
      <TaskStatusMark status="done" bare />
    </>,
  );
  expect(screen.getByRole("img", { name: "Ready" })).toBeTruthy();
  expect(screen.queryByRole("img", { name: "High" })).toBeNull();
  expect(screen.queryByRole("img", { name: "Done" })).toBeNull();
  expect(document.querySelectorAll('[aria-hidden="true"][data-slot]')).toHaveLength(2);
});

it("draws nobody's face named No one, or bare", () => {
  render(
    <>
      <UnassignedFace />
      <UnassignedFace size="glyph" label="Unassigned" />
      <UnassignedFace bare />
    </>,
  );
  expect(screen.getByRole("img", { name: "No one" })).toBeTruthy();
  expect(screen.getByRole("img", { name: "Unassigned" })).toBeTruthy();
  expect(document.querySelectorAll('[data-slot="unassigned-face"]')).toHaveLength(3);
});
