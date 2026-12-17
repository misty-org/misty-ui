import { useState } from "react";
import {
  cleanup,
  render,
  screen,
  fireEvent,
  within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { WorkspaceBoard } from "../src/navigation/workspaces/WorkspaceBoard";
import {
  workspaceBoardLanes,
  moveWorkspaceCards,
  resolveFullLaneDropIndex,
  clampWorkspaceBoardColumnWidth,
  type WorkspaceBoardMove,
} from "../src/navigation/workspaces/workspace_board_model";
import type { WorkspaceEntry } from "../src/navigation/workspaces/workspace_model";

afterEach(cleanup);
const projects = [{ id: "web", name: "Website" }];
const entries: WorkspaceEntry[] = [
  {
    id: "one",
    name: "Launch",
    status: "todo",
    projectId: "web",
    lastActivityAt: 1,
  },
  { id: "two", name: "Guide", status: "todo", lastActivityAt: 2 },
  { id: "three", name: "Samples", status: "in-progress", lastActivityAt: 3 },
  {
    id: "four",
    name: "Deferred",
    status: "completed",
    archived: true,
    lastActivityAt: 4,
  },
];
const button = (name: string) => screen.getByRole("button", { name });
const move = (name: string, key: string) =>
  fireEvent.keyDown(button(name), { key, altKey: true, shiftKey: true });
const lane = (name: string) => within(screen.getByRole("region", { name }));
function openBoard() {
  const open = vi.fn(),
    pin = vi.fn(),
    archive = vi.fn(),
    create = vi.fn(),
    resize = vi.fn(),
    close = vi.fn();
  function Example() {
    const [items, setItems] = useState(entries);
    const onMove: WorkspaceBoardMove = (ids, to, before) =>
      setItems((current) => moveWorkspaceCards(current, ids, to, before, 5));
    return (
      <WorkspaceBoard
        entries={items}
        projects={projects}
        pinned={["one"]}
        onMove={onMove}
        onEdit={vi.fn()}
        onResize={resize}
        onOpen={open}
        onClose={close}
        onCreate={create}
        onArchive={archive}
        onPin={pin}
      />
    );
  }
  render(<Example />);
  return { open, pin, archive, create, resize, close };
}
it("uses visible metadata for search and keeps empty lanes distinct from unmatched lanes", () => {
  const { create, open, close } = openBoard();
  expect(screen.queryByText("Deferred")).toBeNull();
  fireEvent.change(screen.getByLabelText("Search workspace board"), {
    target: { value: "website" },
  });
  expect(lane("Todo").getByText("Launch")).toBeTruthy();
  expect(lane("In progress").getByText("No matches")).toBeTruthy();
  expect(lane("Done").getByText("Empty")).toBeTruthy();
  fireEvent.click(button("New workspace in Done"));
  expect(create).toHaveBeenCalledWith("completed");
  fireEvent.click(button("Launch"));
  expect(open).toHaveBeenCalledWith("one");
  fireEvent.click(button("Close workspace board"));
  expect(close).toHaveBeenCalledOnce();
});
it("moves focused and selected cards between lanes, preserves focus, and reorders rows", () => {
  openBoard();
  move("Launch", "ArrowDown");
  expect(
    lane("Todo")
      .getAllByRole("listitem")
      .map((node) => node.getAttribute("data-reorder-item")),
  ).toEqual(["two", "one"]);
  expect(document.activeElement).toBe(button("Launch"));
  fireEvent.keyDown(button("Guide"), { key: " " });
  fireEvent.click(button("Launch"), { metaKey: true });
  expect(screen.getByText("2 selected")).toBeTruthy();
  move("Launch", "ArrowRight");
  expect(lane("In progress").getAllByRole("listitem")).toHaveLength(3);
  expect(lane("Todo").getByText("Empty")).toBeTruthy();
  expect(document.activeElement).toBe(button("Launch"));
});
it("clamps shared lane widths and adjusts every resize grip by Orca's keyboard steps", () => {
  const { resize } = openBoard();
  const grips = screen.getAllByRole("separator", { name: /Resize workspace/ });
  expect(grips).toHaveLength(4);
  fireEvent.keyDown(grips[0]!, { key: "ArrowRight", shiftKey: true });
  expect(resize).toHaveBeenCalledWith(348);
  expect(
    grips.every((node) => node.getAttribute("aria-valuenow") === "348"),
  ).toBe(true);
  expect([NaN, 10, 900].map(clampWorkspaceBoardColumnWidth)).toEqual([
    308, 220, 520,
  ]);
});
it("aligns the board with the current pane on the right sidebar", () => {
  const shell = document.createElement("div");
  shell.dataset.shellSide = "right";
  const pane = document.createElement("div");
  pane.dataset.workspaceShellContent = "";
  pane.getBoundingClientRect = () => new DOMRect(20, 60, 1500, 750);
  shell.append(pane);
  document.body.append(shell);
  try {
    openBoard();
    const board = screen.getByRole("dialog");
    expect([
      board.style.top,
      board.style.left,
      board.style.width,
      board.style.height,
    ]).toEqual(["60px", "226px", "1294px", "750px"]);
  } finally {
    shell.remove();
  }
});
it("translates filtered drops into the full lane and cannot revive archived cards", () => {
  const fullLaneIds = ["hidden", "one", "hidden2", "two", "hidden3"];
  const resolve = (filteredDropIndex: number, renderedIds = ["one", "two"]) =>
    resolveFullLaneDropIndex({ fullLaneIds, renderedIds, filteredDropIndex });
  expect([resolve(0), resolve(1), resolve(2), resolve(0, [])]).toEqual([
    1, 3, 4, 5,
  ]);
  const result = moveWorkspaceCards(
    entries,
    ["four", "three"],
    "todo",
    "two",
    15,
  );
  expect(result.map((item) => item.id)).toEqual([
    "one",
    "three",
    "two",
    "four",
  ]);
  expect(result.at(-1)).toEqual(entries.at(-1));
  expect(result[1]).toMatchObject({ status: "todo", lastActivityAt: 15 });
  expect(
    workspaceBoardLanes(entries, projects, "🐋".repeat(513)).tooLarge,
  ).toBe(true);
});
it("drops a card into an empty column by pointer without native drag or opening the workspace", () => {
  const { open } = openBoard();
  const card = button("Launch");
  const list = lane("In review").getByRole("list");
  card.getBoundingClientRect = () => new DOMRect(8, 82, 212, 40);
  list.getBoundingClientRect = () => new DOMRect(500, 80, 220, 540);
  fireEvent.pointerDown(card, {
    button: 0,
    buttons: 1,
    pointerId: 2,
    isPrimary: true,
    clientX: 25,
    clientY: 100,
  });
  fireEvent.pointerMove(window, {
    buttons: 1,
    pointerId: 2,
    clientX: 590,
    clientY: 155,
  });
  expect(document.documentElement.dataset.pointerDragging).toBe("true");
  fireEvent.pointerUp(window, { pointerId: 2, clientX: 590, clientY: 155 });
  expect(lane("In review").getByText("Launch")).toBeTruthy();
  expect(lane("Todo").queryByText("Launch")).toBeNull();
  expect(open).not.toHaveBeenCalled();
});

it("filters the board by displayed session activity without indexing folders or opaque IDs", () => {
  const activity = new Map([
    [
      "one",
      {
        sessions: [
          {
            id: "private-session",
            agent: "claude",
            label: "Check payments",
            folder: "/hidden",
            state: "blocked" as const,
          },
        ],
      },
    ],
  ]);
  const visible = (query: string) =>
    workspaceBoardLanes(entries, projects, query, activity).lanes.flatMap(
      (row) => row.rows.map((item) => item.id),
    );
  expect(visible("payments")).toEqual(["one"]);
  expect(visible("needs input")).toEqual(["one"]);
  expect(visible("hidden")).toEqual([]);
  expect(visible("private-session")).toEqual([]);
});
