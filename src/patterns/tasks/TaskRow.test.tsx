import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MenuItem } from "../../overlays/MenuItem";
import { TaskChip, TaskDue, TaskEndMark, TaskFieldChips, TaskRow, taskIsClosed } from "./TaskRow";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const openMenu = (trigger: HTMLElement) => fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false });

it("opens the task from anywhere on the row, its marks and its facts included", () => {
  const onOpen = vi.fn();
  render(
    <TaskRow
      taskKey="HAR-22"
      title="Build the new homepage"
      status="in_progress"
      priority="high"
      checklist={{ done: 3, total: 5 }}
      onOpen={onOpen}
      selected
    />,
  );
  const open = screen.getByRole("button", { name: "HAR-22 Build the new homepage" });
  expect(open.getAttribute("aria-current")).toBe("true");
  fireEvent.click(open);
  expect(onOpen).toHaveBeenCalledTimes(1);
  expect(onOpen.mock.calls[0][0]).toHaveProperty("type", "click");
  fireEvent.click(screen.getByRole("img", { name: "High" }));
  fireEvent.click(screen.getByRole("img", { name: "In progress" }));
  fireEvent.click(screen.getByRole("img", { name: "3 of 5 checklist items done" }));
  expect(onOpen).toHaveBeenCalledTimes(4);
  expect(screen.getByText("HAR-22")).toBeTruthy();
});

it("shows its facts in words its marks are named by", () => {
  render(
    <TaskRow
      taskKey="HAR-9"
      title="Ship it"
      status="todo"
      priority="none"
      subtasks={{ done: 2, total: 4 }}
      checklist={{ done: 5, total: 5 }}
      repeats="Every week on Mon"
      labels={[{ name: "Design", color: 3 }]}
      pullRequest={{ number: 142, state: "open" }}
      assignee={<span>Ana's face</span>}
      fields={[
        { name: "Size", value: "L" },
        { name: "Team", value: "" },
        { name: "Area", value: "Web" },
        { name: "Risk", value: "Low" },
      ]}
      due="Dec 5"
      dueTone="overdue"
      dueLabel="Due Friday, December 5"
      place="Website"
    />,
  );
  expect(screen.getByRole("img", { name: "2 of 4 subtasks done" }).textContent).toBe("2/4");
  expect(screen.getByRole("img", { name: "5 of 5 checklist items done" })).toBeTruthy();
  expect(screen.getByRole("img", { name: "Every week on Mon" })).toBeTruthy();
  expect(screen.getByRole("img", { name: "Tags: Design" })).toBeTruthy();
  expect(screen.getByRole("img", { name: "Pull request 142, open" })).toBeTruthy();
  expect(screen.getByText("Ana's face")).toBeTruthy();
  expect(screen.getByText("Size L")).toBeTruthy();
  expect(screen.getByText("Team")).toBeTruthy();
  expect(screen.getByText("Area Web")).toBeTruthy();
  expect(screen.getByText("+1")).toBeTruthy();
  expect(screen.getByText("Dec 5")).toBeTruthy();
  expect(screen.getByText("Website")).toBeTruthy();
  expect(screen.queryByRole("button", { name: /HAR-9/ })).toBeNull();
});

it("lets its state outrank the due date at its end", () => {
  render(
    <TaskRow taskKey="HAR-1" title="Plan" status="todo" priority="low" due="Tomorrow" state={{ kind: "working" }} />,
  );
  expect(screen.getByRole("img", { name: "Working" })).toBeTruthy();
  expect(screen.queryByText("Tomorrow")).toBeNull();
});

it("folds its subtasks with its chevron without opening it", () => {
  const onOpen = vi.fn();
  const onToggle = vi.fn();
  const { rerender } = render(
    <TaskRow taskKey="HAR-2" title="Parent" status="todo" priority="medium" fold={{ open: false, onToggle }} onOpen={onOpen} />,
  );
  const fold = screen.getByRole("button", { name: "Show subtasks of Parent" });
  expect(fold.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(fold);
  expect(onToggle).toHaveBeenCalledOnce();
  expect(onOpen).not.toHaveBeenCalled();
  rerender(
    <TaskRow taskKey="HAR-2" title="Parent" status="todo" priority="medium" fold={{ open: true, onToggle }} onOpen={onOpen} />,
  );
  expect(screen.getByRole("button", { name: "Hide subtasks of Parent" }).getAttribute("aria-expanded")).toBe("true");
});

it("leaves out its key and status when asked, sets subtasks in and marks a pick", () => {
  render(
    <TaskRow
      taskKey="HAR-3"
      title="Child"
      status="done"
      priority="urgent"
      hideKey
      hideStatus
      depth={9}
      checked
      data-testid="row"
    />,
  );
  const row = screen.getByTestId("row");
  expect(row.getAttribute("data-checked")).toBe("true");
  expect(row.style.paddingInlineStart).toContain("26");
  expect(screen.queryByText("HAR-3")).toBeNull();
  expect(screen.queryByRole("img", { name: "Done" })).toBeNull();
  expect(screen.getByRole("img", { name: "Picked" })).toBeTruthy();
});

it("hands its marks to the caller's pickers, the due date moving among its facts", () => {
  const pick = vi.fn();
  render(
    <TaskRow
      taskKey="HAR-4"
      title="Pickers"
      status="todo"
      priority="high"
      labels={[{ name: "Bug", color: 6 }]}
      assignee={<span>Sam</span>}
      due="Fri"
      controls={{
        priority: (mark) => (
          <TaskChip label="Change priority" onClick={pick}>
            {mark}
          </TaskChip>
        ),
        labels: (dots) => <TaskChip label="Change labels">{dots}</TaskChip>,
        assignee: (face) => <TaskChip label="Change assignee">{face}</TaskChip>,
        due: (text) => <TaskChip label="Change due date">{text}</TaskChip>,
      }}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Change priority" }));
  expect(pick).toHaveBeenCalledOnce();
  expect(screen.getByRole("button", { name: "Change labels" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Change assignee" }).textContent).toBe("Sam");
  expect(within(screen.getByRole("button", { name: "Change due date" })).getByText("Fri")).toBeTruthy();
  expect(document.querySelector('[data-slot="task-row-end"]')).toBeNull();
});

it("keeps a chip's press from reaching the row", () => {
  const outer = vi.fn();
  const inner = vi.fn();
  render(
    <div onClick={outer} onPointerDown={outer}>
      <TaskChip label="Chip" onClick={inner} />
      <TaskChip label="Bare chip" />
    </div>,
  );
  fireEvent.pointerDown(screen.getByRole("button", { name: "Chip" }));
  fireEvent.click(screen.getByRole("button", { name: "Chip" }));
  fireEvent.click(screen.getByRole("button", { name: "Bare chip" }));
  expect(inner).toHaveBeenCalledOnce();
  expect(outer).not.toHaveBeenCalled();
});

it("opens its actions from the ⋯ and the menu runs them", () => {
  const copy = vi.fn();
  render(
    <TaskRow
      taskKey="HAR-5"
      title="With menu"
      status="in_review"
      priority="medium"
      due="Mon"
      menu={<MenuItem label="Copy link" onSelect={copy} />}
    />,
  );
  openMenu(screen.getByRole("button", { name: "Actions for HAR-5" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "Copy link" }));
  expect(copy).toHaveBeenCalledOnce();
});

it("names the ⋯ as the caller asks", () => {
  render(
    <TaskRow taskKey="HAR-6" title="Named" status="todo" priority="medium" menuLabel="Task actions" menu={() => null} />,
  );
  expect(screen.getByRole("button", { name: "Task actions" })).toBeTruthy();
});

it("lists subtasks and pull requests while their marks are hovered, and pressing one opens it", () => {
  vi.useFakeTimers();
  const onOpen = vi.fn();
  const openSubtask = vi.fn();
  render(
    <TaskRow
      taskKey="HAR-7"
      title="Hover"
      status="todo"
      priority="medium"
      onOpen={onOpen}
      subtasks={{ done: 1, total: 2, items: [{ id: "a", label: "First", onSelect: openSubtask }] }}
      pullRequest={{ number: 9, state: "merged", items: [{ id: "p", label: "Fix it" }] }}
    />,
  );
  const subtasks = screen.getByRole("button", { name: "1 of 2 subtasks done" });
  fireEvent.click(subtasks);
  expect(onOpen).toHaveBeenCalledOnce();
  fireEvent.pointerEnter(subtasks);
  act(() => vi.advanceTimersByTime(400));
  fireEvent.click(screen.getByRole("button", { name: "First" }));
  expect(openSubtask).toHaveBeenCalledOnce();
  const pr = screen.getByRole("button", { name: "Pull request 9" });
  fireEvent.click(pr);
  expect(onOpen).toHaveBeenCalledTimes(2);
});

it("says when a task is over", () => {
  expect(taskIsClosed("done")).toBe(true);
  expect(taskIsClosed("canceled")).toBe(true);
  expect(taskIsClosed("todo")).toBe(false);
  expect(taskIsClosed(undefined)).toBe(false);
});

it("draws the end mark only when there is something to show", () => {
  const { container, rerender } = render(<TaskEndMark />);
  expect(container.textContent).toBe("");
  rerender(<TaskEndMark due="Today" dueTone="today" />);
  expect(screen.getByText("Today")).toBeTruthy();
  rerender(<TaskDue due="Soon" tone="soon" />);
  expect(screen.getByText("Soon")).toBeTruthy();
});

it("shows every field when they fit", () => {
  render(<TaskFieldChips fields={[{ name: "Size", value: "S" }]} most={2} />);
  expect(screen.getByText("Size S")).toBeTruthy();
  expect(screen.queryByText(/^\+/)).toBeNull();
});
