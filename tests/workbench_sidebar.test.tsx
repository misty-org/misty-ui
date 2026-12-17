import { useState } from "react";
import { afterEach, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import {
  WorkbenchSidebar,
  type WorkbenchListState,
} from "../src/navigation/workbench/WorkbenchSidebar";
import { mergeHeldOrder } from "../src/navigation/workbench/held_order";
import { NavBranch, NavRow } from "../src/navigation/NavRow";

afterEach(cleanup);
const button = (name: string) => screen.getByRole("button", { name });
const key = (node: HTMLElement, key: string) =>
  fireEvent.keyDown(node, { key });
function Demo({
  open = vi.fn(),
  sort = "name",
  recent = 1,
  pins = [],
}: {
  open?: () => void;
  sort?: WorkbenchListState["sort"];
  recent?: number;
  pins?: string[];
}) {
  const [state, setState] = useState<WorkbenchListState>({
    sort,
    pinned: pins,
    collapsed: [],
  });
  return (
    <WorkbenchSidebar
      state={state}
      onChange={setState}
      sections={[
        {
          id: "projects",
          title: "Projects",
          rows: [
            {
              id: "ten",
              title: "Repo 10",
              icon: null,
              updatedAt: recent,
              onOpen: open,
            },
            {
              id: "two",
              title: "Repo 2",
              icon: null,
              updatedAt: 2,
              current: true,
              onOpen: open,
            },
          ],
        },
        {
          id: "bots",
          title: "Agents",
          rows: [
            {
              id: "b",
              title: "Émile",
              keywords: "Review engineer",
              icon: null,
              onOpen: open,
            },
          ],
        },
      ]}
    />
  );
}
it("folds accents and matches reordered word prefixes without typos", () => {
  render(<Demo />);
  const input = screen.getByLabelText("Search workspaces and tabs");
  fireEvent.change(input, { target: { value: "eng emi" } });
  expect(button("Émile")).toBeTruthy();
  expect(screen.queryByText("Repo 10")).toBeNull();
  fireEvent.change(input, { target: { value: "emlie" } });
  expect(screen.getByText("No matching items")).toBeTruthy();
  key(input, "Escape");
  expect(button("Repo 2")).toBeTruthy();
});
it("uses natural order, wraps keyboard navigation, and reveals the current row", async () => {
  const open = vi.fn();
  render(<Demo open={open} />);
  const input = screen.getByLabelText("Search workspaces and tabs");
  key(input, "ArrowDown");
  expect(document.activeElement).toBe(button("Repo 2"));
  key(button("Repo 2"), "ArrowDown");
  expect(document.activeElement).toBe(button("Repo 10"));
  key(button("Repo 10"), "End");
  expect(document.activeElement).toBe(button("Émile"));
  fireEvent.click(button("Émile"));
  expect(open).toHaveBeenCalledTimes(1);
  fireEvent.change(input, { target: { value: "missing" } });
  fireEvent.click(button("Reveal current"));
  await waitFor(() => expect(document.activeElement).toBe(button("Repo 2")));
});
it("pins a row once and restores its section on unpin", async () => {
  render(<Demo />);
  key(button("Actions for Repo 2"), "Enter");
  key(await screen.findByRole("menuitem", { name: "Pin" }), "Enter");
  const group = await screen.findByRole("region", { name: "Pinned" });
  expect(within(group).getByText("Repo 2")).toBeTruthy();
  expect(screen.getAllByText("Repo 2")).toHaveLength(1);
  key(button("Actions for Repo 2"), "Enter");
  key(await screen.findByRole("menuitem", { name: "Unpin" }), "Enter");
  await waitFor(() =>
    expect(screen.queryByRole("region", { name: "Pinned" })).toBeNull(),
  );
  expect(button("Repo 2")).toBeTruthy();
});

it("navigates expanded threads and reveals the current thread without stealing tool keys", async () => {
  render(
    <WorkbenchSidebar
      state={{ sort: "default", collapsed: [], pinned: [] }}
      onChange={() => {}}
      sections={[
        {
          id: "agents",
          title: "Bots",
          rows: [
            {
              id: "session",
              title: "Scout",
              icon: null,
              current: true,
              onOpen: () => {},
              content: (
                <>
                  <div>
                    <NavRow face current>
                      Scout
                    </NavRow>
                    <button type="button">Agent settings</button>
                  </div>
                  <NavBranch under="face">
                    <div>
                      <NavRow nested="face" current>
                        Review
                      </NavRow>
                    </div>
                    <div>
                      <NavRow nested="face" disabled>
                        Unavailable
                      </NavRow>
                    </div>
                    <div>
                      <NavRow nested="face">Follow up</NavRow>
                    </div>
                  </NavBranch>
                </>
              ),
            },
          ],
        },
      ]}
    />,
  );
  key(screen.getByLabelText("Search workspaces and tabs"), "ArrowDown");
  expect(document.activeElement).toBe(button("Scout"));
  key(button("Scout"), "ArrowDown");
  expect(document.activeElement).toBe(button("Review"));
  key(button("Review"), "ArrowDown");
  expect(document.activeElement).toBe(button("Follow up"));
  key(button("Follow up"), "ArrowUp");
  expect(document.activeElement).toBe(button("Review"));
  button("Agent settings").focus();
  key(button("Agent settings"), "Home");
  expect(document.activeElement).toBe(button("Agent settings"));
  fireEvent.click(button("Reveal current"));
  await waitFor(() => expect(document.activeElement).toBe(button("Review")));
});
it("retains active order while the pointer is inside and accepts arrivals and departures", () => {
  const { rerender } = render(<Demo sort="recent" />);
  const container = screen.getByRole("region", { name: "Workbench tabs" });
  const order = () => screen.getAllByText(/^Repo /).map((n) => n.textContent);
  fireEvent.pointerEnter(container);
  rerender(<Demo sort="recent" recent={5} />);
  expect(order()).toEqual(["Repo 2", "Repo 10"]);
  act(() => fireEvent.pointerLeave(container));
  expect(order()).toEqual(["Repo 10", "Repo 2"]);
  expect(mergeHeldOrder(["a", "b", "c"], ["c", "a", "d"])).toEqual([
    "a",
    "d",
    "c",
  ]);
});

function SplitSidebar() {
  const [state, setState] = useState<WorkbenchListState>({
    collapsed: [],
    sort: "default",
    pinned: [],
  });
  return (
    <WorkbenchSidebar
      state={state}
      onChange={setState}
      checklist={<span>Setup</span>}
      sections={[
        {
          id: "agents",
          title: "Bots",
          rows: [
            {
              id: "main",
              icon: null,
              title: "Main",
              face: <span>Local bot</span>,
              onOpen: vi.fn(),
            },
          ],
        },
        {
          id: "tabs",
          title: "Open tabs",
          rows: [
            {
              id: "chat",
              icon: null,
              title: "Team notes",
              onOpen: vi.fn(),
              current: true,
            },
          ],
        },
        {
          id: "workspaces",
          title: "Workspaces",
          rows: [
            { id: "workspace", icon: null, title: "Release", onOpen: vi.fn() },
          ],
        },
      ]}
    />
  );
}
it("keeps tabs reachable from search and reveal without repeating them in the bots list", async () => {
  render(<SplitSidebar />);
  expect(screen.queryByText("Open tabs")).toBeNull();
  expect(screen.getByText("Local bot")).toBeTruthy();
  expect(screen.getByText("Setup")).toBeTruthy();
  const query = screen.getByLabelText("Search workspaces and tabs");
  fireEvent.change(query, { target: { value: "Team" } });
  expect(button("Team notes")).toBeTruthy();
  expect(screen.queryByText("Setup")).toBeNull();
  key(query, "Escape");
  expect(screen.queryByText("Team notes")).toBeNull();
  fireEvent.click(button("Reveal current"));
  await waitFor(() =>
    expect(document.activeElement).toBe(button("Team notes")),
  );
  fireEvent.click(button("Clear section filter"));
  expect(button("Main")).toBeTruthy();
});
it("collapses, resizes and resets the Bots divider while keeping workspaces visible", () => {
  render(<SplitSidebar />);
  const divider = () =>
    screen.getByRole("separator", { name: "Resize bots and projects" });
  const section = divider().closest<HTMLElement>("[data-sidebar-bots-split]")!;
  const projects = document.querySelector("[data-sidebar-projects-list]")!;
  Object.defineProperty(section, "offsetHeight", { value: 160 });
  Object.defineProperty(projects, "offsetHeight", { value: 260 });
  key(divider(), "ArrowDown");
  expect(section.style.maxHeight).toBe("168px");
  fireEvent.mouseDown(divider(), { detail: 2 });
  expect(section.style.maxHeight).toBe("");
  fireEvent.click(button("Collapse Bots"));
  expect(
    screen.queryByRole("separator", { name: "Resize bots and projects" }),
  ).toBeNull();
  expect(button("Release")).toBeTruthy();
  fireEvent.click(button("Expand Bots"));
  expect(divider()).toBeTruthy();
});
it("falls back to all sections after removing a filtered section", async () => {
  const view = render(<SplitSidebar />);
  fireEvent.click(button("Reveal current"));
  await waitFor(() =>
    expect(document.activeElement).toBe(button("Team notes")),
  );
  view.rerender(
    <WorkbenchSidebar
      sections={[
        {
          id: "project:one",
          title: "Website",
          rows: [{ id: "one", icon: null, title: "Preview", onOpen: vi.fn() }],
        },
      ]}
      state={{ pinned: [], collapsed: [], sort: "default" }}
      onChange={vi.fn()}
    />,
  );
  expect(button("Preview")).toBeTruthy();
  expect(
    screen.queryByRole("button", { name: "Clear section filter" }),
  ).toBeNull();
});

function ordered(sort: WorkbenchListState["sort"] = "default") {
  const changed = vi.fn(),
    opened = vi.fn();
  function Rows() {
    const [ids, setIds] = useState(["one", "hidden", "two"]);
    return (
      <WorkbenchSidebar
        state={{ sort, collapsed: [], pinned: [] }}
        onChange={vi.fn()}
        sections={[
          {
            id: "local",
            title: "Workspaces",
            onReorder: (from, to) => {
              changed(from, to);
              let at = 0;
              setIds(ids.map((id) => (from.includes(id) ? to[at++]! : id)));
            },
            rows: ids.map((id) => ({
              id,
              title: id === "hidden" ? "Hidden" : "Active " + id,
              icon: null,
              onOpen: opened,
            })),
          },
        ]}
      />
    );
  }
  render(<Rows />);
  return { changed, opened };
}
it("reorders visible default workspace rows by keyboard, leaving unmatched rows in their slots", () => {
  const { changed, opened } = ordered();
  const field = screen.getByLabelText("Search workspaces and tabs");
  fireEvent.change(field, { target: { value: "Active" } });
  const from = button("Active one");
  from.focus();
  fireEvent.keyDown(from, { key: "ArrowDown", altKey: true, shiftKey: true });
  expect(changed).toHaveBeenCalledWith(["one", "two"], ["two", "one"]);
  expect(document.activeElement).toBe(from);
  fireEvent.change(field, { target: { value: "" } });
  expect(
    screen
      .getAllByRole("button", { name: /^(Active |Hidden$)/ })
      .map((node) => node.getAttribute("aria-label")),
  ).toEqual(["Active two", "Hidden", "Active one"]);
  expect(opened).not.toHaveBeenCalled();
});
it("respects automatic sidebar sorting instead of overwriting a manual order", () => {
  const { changed } = ordered("name");
  fireEvent.keyDown(button("Active one"), {
    key: "ArrowDown",
    altKey: true,
    shiftKey: true,
  });
  expect(changed).not.toHaveBeenCalled();
});
it("uses a local pointer gesture to reorder a workspace without opening it", () => {
  const { changed, opened } = ordered();
  const card = button("Active one");
  const list = card.closest<HTMLElement>("[data-reorder-list]")!;
  list.getBoundingClientRect = () => new DOMRect(5, 50, 238, 120);
  list
    .querySelectorAll<HTMLElement>("[data-reorder-item]")
    .forEach((row, index) => {
      row.getBoundingClientRect = () =>
        new DOMRect(8, 55 + 36 * index, 222, 36);
    });
  card.getBoundingClientRect = () => new DOMRect(8, 55, 222, 36);
  fireEvent.pointerDown(card, {
    button: 0,
    buttons: 1,
    pointerId: 3,
    isPrimary: true,
    clientX: 52,
    clientY: 68,
  });
  fireEvent.pointerMove(window, {
    buttons: 1,
    pointerId: 3,
    clientX: 60,
    clientY: 154,
  });
  fireEvent.pointerUp(window, { pointerId: 3, clientX: 60, clientY: 154 });
  expect(changed).toHaveBeenCalledWith(
    ["one", "hidden", "two"],
    ["hidden", "two", "one"],
  );
  expect(opened).not.toHaveBeenCalled();
});

it("keeps the worktree status lane, live agents and navigation independent in a pinned row", async () => {
  const open = vi.fn(),
    change = vi.fn();
  render(
    <WorkbenchSidebar
      state={{ sort: "name", pinned: ["local:a"], collapsed: [] }}
      onChange={vi.fn()}
      sections={[
        {
          id: "local-workspaces",
          title: "Workspaces",
          rows: [
            {
              id: "local:a",
              title: "Build",
              detail: "feature, App, Todo",
              icon: null,
              onOpen: open,
              workspaceCard: {
                title: "Build",
                branch: "feature",
                project: "App",
                status: "todo",
                onStatusChange: change,
                sessions: [
                  { id: "one", agent: "codex", state: "blocked" },
                  { id: "two", agent: "claude", state: "working" },
                ],
              },
            },
          ],
        },
      ]}
    />,
  );
  const row = button("Build, feature, App, Todo");
  expect(row.querySelectorAll("[data-agent-mark-badge]")).toHaveLength(2);
  expect(within(row).getByText("Needs input")).toBeTruthy();
  expect(within(row).getByText("feature")).toBeTruthy();
  const status = button("Status of Build, Todo");
  fireEvent.keyDown(status, { key: "Enter" });
  fireEvent.click(
    await screen.findByRole("menuitemradio", { name: "In review" }),
  );
  expect(change).toHaveBeenCalledWith("in-review");
  expect(open).not.toHaveBeenCalled();
  fireEvent.click(row);
  expect(open).toHaveBeenCalledOnce();
});

it("clears sidebar filters from Orca's empty worktree state", () => {
  render(<Demo />);
  const query = screen.getByLabelText("Search workspaces and tabs");
  fireEvent.change(query, { target: { value: "cannot-match" } });
  fireEvent.click(button("Clear filters"));
  expect(button("Repo 2")).toBeTruthy();
});

it("opens live workspace sessions independently and confirms before stopping the selected one", async () => {
  const open = vi.fn(),
    reveal = vi.fn(),
    stop = vi.fn(async () => {});
  render(
    <WorkbenchSidebar
      state={{ sort: "default", pinned: [], collapsed: [] }}
      onChange={vi.fn()}
      sections={[
        {
          id: "local",
          title: "Workspaces",
          rows: [
            {
              id: "local:a",
              title: "Build",
              icon: null,
              onOpen: open,
              workspaceCard: {
                title: "Build",
                status: "todo",
                onStatusChange: vi.fn(),
                onOpenSession: reveal,
                onCopySessionId: vi.fn(),
                onStopSession: stop,
                sessions: [
                  {
                    id: "one",
                    label: "Check",
                    agent: "codex",
                    state: "blocked",
                    binding: "unbound",
                    folder: "/repo",
                  },
                  {
                    id: "two",
                    label: "Run tests",
                    agent: "claude",
                    state: "working",
                    binding: "bound",
                    folder: "/repo",
                  },
                ],
              },
            },
          ],
        },
      ]}
    />,
  );
  const disclosure = button("Expand 2 sessions in Build");
  fireEvent.click(disclosure);
  expect(open).not.toHaveBeenCalled();
  key(disclosure, "ArrowDown");
  expect(document.activeElement).toBe(button("Reconnect Check, Needs input"));
  fireEvent.click(button("Reconnect Check, Needs input"));
  expect(reveal).toHaveBeenCalledExactlyOnceWith("one");
  fireEvent.contextMenu(button("Resume Run tests, Working"));
  fireEvent.click(await screen.findByRole("menuitem", { name: "Stop agent" }));
  expect(stop).not.toHaveBeenCalled();
  await screen.findByRole("alertdialog", { name: "Stop “Run tests”?" });
  fireEvent.click(button("Stop agent"));
  expect(stop).toHaveBeenCalledExactlyOnceWith("two");
  expect(open).not.toHaveBeenCalled();
});
