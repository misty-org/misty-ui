import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { Archive } from "lucide-react";
import { afterEach, expect, it, vi } from "vitest";
import { MenuItem } from "../../overlays/MenuItem";
import { TaskChip } from "./TaskRow";
import { TaskBoard, TaskBoardColumn, TaskCard } from "./TaskBoard";

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  await new Promise((resolve) => setTimeout(resolve, 0));
});

const openMenu = (trigger: HTMLElement) => fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false });

function Board({
  onMove,
  sortedBy,
}: {
  onMove?: (card: string, column: string, before: string | null) => void;
  sortedBy?: string;
}) {
  return (
    <TaskBoard label="Website launch" onMove={onMove} sortedBy={sortedBy}>
      <TaskBoardColumn id="todo" status="todo" title="Todo" count={3}>
        {["a", "b", "c"].map((id) => (
          <TaskCard key={id} id={id} taskKey={`WEB-${id}`} title={`Card ${id}`} priority="none" onOpen={() => {}} />
        ))}
      </TaskBoardColumn>
      <TaskBoardColumn id="doing" status="in_progress" title="Doing">
        {["d", "e"].map((id) => (
          <TaskCard key={id} id={id} taskKey={`WEB-${id}`} title={`Card ${id}`} priority="none" onOpen={() => {}} />
        ))}
      </TaskBoardColumn>
      <TaskBoardColumn id="done" title="Done" />
    </TaskBoard>
  );
}

const card = (id: string) => screen.getByRole("button", { name: `WEB-${id} Card ${id}` });
const keys = (target: HTMLElement, key: string, extra: Record<string, boolean> = {}) =>
  fireEvent.keyDown(target, { key, altKey: true, shiftKey: true, ...extra });

it("moves a focused card with ⌥⇧ and the arrows, within its column and across columns", () => {
  const onMove = vi.fn();
  render(<Board onMove={onMove} />);
  expect(screen.getByRole("group", { name: "Website launch" })).toBeTruthy();
  keys(card("a"), "ArrowDown");
  expect(onMove).toHaveBeenLastCalledWith("a", "todo", "c");
  keys(card("c"), "ArrowUp");
  expect(onMove).toHaveBeenLastCalledWith("c", "todo", "b");
  keys(card("b"), "ArrowDown");
  expect(onMove).toHaveBeenLastCalledWith("b", "todo", null);
  onMove.mockClear();
  keys(card("a"), "ArrowUp");
  keys(card("c"), "ArrowDown");
  keys(card("a"), "ArrowLeft");
  keys(card("e"), "ArrowRight", { ctrlKey: true });
  fireEvent.keyDown(card("a"), { key: "ArrowRight", altKey: true });
  keys(card("a"), "Enter");
  expect(onMove).not.toHaveBeenCalled();
  keys(card("a"), "ArrowRight");
  expect(onMove).toHaveBeenLastCalledWith("a", "doing", null);
  keys(card("e"), "ArrowRight");
  expect(onMove).toHaveBeenLastCalledWith("e", "done", null);
  keys(card("d"), "ArrowLeft");
  expect(onMove).toHaveBeenLastCalledWith("d", "todo", null);
});

it("keeps cards in a sorted column's own order", () => {
  const onMove = vi.fn();
  render(<Board onMove={onMove} sortedBy="priority" />);
  keys(card("a"), "ArrowDown");
  keys(card("b"), "ArrowUp");
  expect(onMove).not.toHaveBeenCalled();
  keys(card("b"), "ArrowRight");
  expect(onMove).toHaveBeenCalledWith("b", "doing", null);
});

it("doesn't move anything on a board that can't be changed", () => {
  render(<Board />);
  keys(card("a"), "ArrowRight");
  keys(card("a"), "ArrowDown");
  expect(card("a")).toBeTruthy();
});

function layout() {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const column = this.closest<HTMLElement>("[data-task-column]");
    const columns = [...document.querySelectorAll("[data-task-column]")];
    const x = column ? columns.indexOf(column) * 220 : 0;
    if (this.hasAttribute("data-reorder-list")) return new DOMRect(x, 0, 200, 300);
    const item = this.closest<HTMLElement>("[data-reorder-item]");
    if (item) {
      const siblings = [...item.parentElement!.querySelectorAll(":scope > [data-reorder-item]")];
      return new DOMRect(x, siblings.indexOf(item) * 40, 200, 40);
    }
    return new DOMRect(0, 0, 1000, 1000);
  });
}

function pointer(element: EventTarget, type: string, x: number, y: number) {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    button: 0,
    buttons: type === "pointerup" ? 0 : 1,
  });
  Object.defineProperties(event, { pointerId: { value: 1 }, isPrimary: { value: true } });
  act(() => element.dispatchEvent(event));
}

function drag(id: string, x: number, y: number) {
  const target = card(id);
  const rect = target.getBoundingClientRect();
  pointer(target, "pointerdown", rect.x + 10, rect.y + 10);
  pointer(window, "pointermove", x, y);
  pointer(window, "pointerup", x, y);
}

it("drops a dragged card before the card under the pointer in another column", () => {
  layout();
  const onMove = vi.fn();
  render(<Board onMove={onMove} />);
  drag("a", 300, 50);
  expect(onMove).toHaveBeenCalledExactlyOnceWith("a", "doing", "e");
});

it("drops a card at a column's end, into an empty column, and ignores a drop where it was", () => {
  layout();
  const onMove = vi.fn();
  render(<Board onMove={onMove} />);
  drag("a", 100, 110);
  expect(onMove).toHaveBeenLastCalledWith("a", "todo", null);
  drag("b", 520, 50);
  expect(onMove).toHaveBeenLastCalledWith("b", "done", null);
  onMove.mockClear();
  drag("a", 100, 50);
  expect(onMove).not.toHaveBeenCalled();
});

it("drops at the end of a sorted column, leaving a card's own column alone", () => {
  layout();
  const onMove = vi.fn();
  render(<Board onMove={onMove} sortedBy="priority" />);
  drag("a", 100, 110);
  expect(onMove).not.toHaveBeenCalled();
  drag("a", 300, 10);
  expect(onMove).toHaveBeenCalledExactlyOnceWith("a", "doing", null);
});

it("heads a column with its name, count and a button that adds a task there", () => {
  const onAdd = vi.fn();
  const archive = vi.fn();
  render(
    <TaskBoard label="Board">
      <TaskBoardColumn id="todo" status="todo" title="Todo" count={12} onAdd={onAdd} addLabel="New todo" footer={<span>Add task</span>} />
      <TaskBoardColumn id="done" status="done" title="Done" onAdd={onAdd} action={{ label: "Archive all", icon: Archive, onSelect: archive }} />
    </TaskBoard>,
  );
  const todo = screen.getByRole("region", { name: "Todo" });
  expect(within(todo).getByText("12")).toBeTruthy();
  expect(within(todo).getByText("Add task")).toBeTruthy();
  fireEvent.click(within(todo).getByRole("button", { name: "New todo" }));
  expect(onAdd).toHaveBeenCalledOnce();
  const done = screen.getByRole("region", { name: "Done" });
  expect(within(done).queryByRole("button", { name: "New task" })).toBeNull();
  fireEvent.click(within(done).getByRole("button", { name: "Archive all" }));
  expect(archive).toHaveBeenCalledOnce();
});

it("draws a column alone outside a board", () => {
  render(
    <TaskBoardColumn id="x" title="Loose">
      <TaskCard id="x1" taskKey="X-1" title="Alone" priority="low" />
    </TaskBoardColumn>,
  );
  expect(screen.getByRole("list")).toBeTruthy();
  expect(screen.getByRole("listitem").textContent).toContain("Alone");
});

it("shows a card's facts as chips along its foot and opens on a press", () => {
  const onOpen = vi.fn();
  render(
    <TaskCard
      id="t"
      taskKey="WEB-31"
      title="Redirect the old pricing links"
      status="in_progress"
      priority="high"
      due="Oct 2"
      dueTone="overdue"
      dueLabel="Due October 2"
      repeats="Every Monday"
      subtasks={{ done: 1, total: 3 }}
      checklist={{ done: 2, total: 2 }}
      pullRequest={{ number: 12, state: "closed" }}
      labels={[
        { name: "Web", color: 4 },
        { name: "Bug", color: 6 },
        { name: "Later", color: 1 },
      ]}
      fields={[
        { name: "Size", value: "M" },
        { name: "Area", value: "Ops" },
        { name: "Risk", value: "High" },
      ]}
      state={{ kind: "waiting" }}
      assignee={<span>Ana</span>}
      onOpen={onOpen}
      selected
    />,
  );
  const open = screen.getByRole("button", { name: "WEB-31 Redirect the old pricing links" });
  expect(open.getAttribute("aria-current")).toBe("true");
  fireEvent.click(open);
  expect(onOpen).toHaveBeenCalledOnce();
  expect(screen.getByRole("img", { name: "High" })).toBeTruthy();
  expect(screen.getByText("Oct 2")).toBeTruthy();
  expect(screen.getByRole("img", { name: "Every Monday" })).toBeTruthy();
  expect(screen.getByRole("img", { name: "2 of 2 checklist items done" })).toBeTruthy();
  expect(screen.getByRole("img", { name: "Pull request 12, closed" })).toBeTruthy();
  expect(screen.getByText("Web, Bug")).toBeTruthy();
  expect(screen.getAllByText("+1")).toHaveLength(2);
  expect(screen.getByText("Size M")).toBeTruthy();
  expect(screen.getByRole("img", { name: "Waiting for you" })).toBeTruthy();
  expect(screen.getByText("Ana")).toBeTruthy();
  expect(screen.getAllByRole("listitem")[0].getAttribute("data-selected")).toBe("true");
});

it("goes quiet once done, leaving its foot out", () => {
  render(<TaskCard id="q" taskKey="WEB-1" title="Finished" status="done" priority="high" due="Mon" hideKey checked />);
  expect(screen.queryByRole("img", { name: "High" })).toBeNull();
  expect(screen.queryByText("Mon")).toBeNull();
  expect(screen.queryByText("WEB-1")).toBeNull();
  expect(screen.getByRole("img", { name: "Picked" })).toBeTruthy();
  expect(document.querySelector('[data-slot="task-card-chip"]')).toBeNull();
});

it("leaves a card's priority out while nobody has ranked it", () => {
  render(<TaskCard id="n" taskKey="WEB-2" title="Unranked" priority="none" />);
  expect(screen.queryByRole("img", { name: "No priority" })).toBeNull();
});

it("hands a card's marks to the caller's pickers", () => {
  const assign = vi.fn();
  render(
    <TaskCard
      id="p"
      taskKey="WEB-3"
      title="Pickers"
      priority="none"
      due="Fri"
      labels={[{ name: "Web", color: 4 }]}
      assignee={<span>Sam</span>}
      controls={{
        priority: (mark) => <TaskChip label="Priority">{mark}</TaskChip>,
        due: (mark) => <TaskChip label="Due date">{mark}</TaskChip>,
        labels: (mark) => <TaskChip label="Labels">{mark}</TaskChip>,
        assignee: (face) => (
          <TaskChip label="Assignee" onClick={assign}>
            {face}
          </TaskChip>
        ),
      }}
    />,
  );
  expect(screen.getByRole("button", { name: "Priority" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Due date" }).textContent).toContain("Fri");
  expect(screen.getByRole("button", { name: "Labels" }).textContent).toContain("Web");
  fireEvent.click(screen.getByRole("button", { name: "Assignee" }));
  expect(assign).toHaveBeenCalledOnce();
});

it("opens a card's actions from its ⋯", () => {
  const archive = vi.fn();
  render(
    <TaskCard
      id="m"
      taskKey="WEB-4"
      title="Menu"
      priority="low"
      assignee={<span>Ana</span>}
      menu={<MenuItem label="Archive" onSelect={archive} />}
    />,
  );
  openMenu(screen.getByRole("button", { name: "Actions for WEB-4" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "Archive" }));
  expect(archive).toHaveBeenCalledOnce();
});

it("names a card's ⋯ as asked, with no face beside it", () => {
  render(<TaskCard id="m2" taskKey="WEB-5" title="Named" priority="low" menuLabel="Card actions" menu={<MenuItem label="Copy" />} />);
  expect(screen.getByRole("button", { name: "Card actions" })).toBeTruthy();
});
