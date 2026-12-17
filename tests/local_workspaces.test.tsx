import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { WorkspaceComposer } from "../src/navigation/workspaces/WorkspaceComposer";
import { WorkspaceJumpPalette } from "../src/navigation/workspaces/WorkspaceJumpPalette";
import {
  groupWorkspaceEntries,
  orderWorkspaceChoices,
  workspaceNavigationOrder,
  type WorkspaceEntry,
} from "../src/navigation/workspaces/workspace_model";
import { selectSuggestedCreatureName } from "../src/navigation/workspaces/workspace_suggestions";
import { MARINE_CREATURE_NAMES_PRIMARY } from "../src/navigation/workspaces/marine_creatures_primary";
import { MARINE_CREATURE_NAMES_SECONDARY } from "../src/navigation/workspaces/marine_creatures_secondary";

beforeAll(() => {
  if (!Element.prototype.scrollIntoView)
    Element.prototype.scrollIntoView = () => {};
});
afterEach(cleanup);
const projects = [{ id: "web", name: "Website" }];
const launch: WorkspaceEntry = {
  id: "one",
  name: "Launch",
  projectId: "web",
  status: "in-progress",
  visitedAt: 100,
  lastActivityAt: 130,
};
const docs: WorkspaceEntry = {
  id: "two",
  name: "Documentation",
  status: "in-review",
  visitedAt: 200,
  lastActivityAt: 240,
};
const earlier: WorkspaceEntry = {
  id: "archive",
  name: "Design",
  status: "completed",
  archived: true,
  lastActivityAt: 250,
};
const entries = [launch, docs, earlier];
const button = (name: string) => screen.getByRole("button", { name });
it("shuffles without submitting and accepts a workspace before any project or folder exists", () => {
  const save = vi.fn();
  render(
    <WorkspaceComposer
      entries={entries}
      projects={[]}
      onSave={save}
      onClose={vi.fn()}
    />,
  );
  const name = screen.getByRole("textbox", {
    name: "Workspace name",
  }) as HTMLInputElement;
  const original = name.value;
  expect(original).toBeTruthy();
  fireEvent.click(button("Suggest another name"));
  expect(name.value).not.toBe(original);
  expect(save).not.toHaveBeenCalled();
  fireEvent.change(name, { target: { value: " DeSIGn " } });
  expect(button("Create workspace").hasAttribute("disabled")).toBe(true);
  fireEvent.change(name, { target: { value: " New site " } });
  fireEvent.click(button("Create workspace"));
  expect(save).toHaveBeenCalledExactlyOnceWith({
    name: "New site",
    projectId: undefined,
    status: "todo",
  });
});
it("preserves an existing project during rename without exposing its id when unavailable", () => {
  const save = vi.fn();
  render(
    <WorkspaceComposer
      entries={entries}
      editing={launch}
      projects={[]}
      onSave={save}
      onClose={vi.fn()}
    />,
  );
  expect(
    screen.getByRole("combobox", { name: "Project" }).textContent,
  ).toContain("Unavailable project");
  expect(screen.queryByText("web")).toBeNull();
  fireEvent.change(screen.getByRole("textbox"), {
    target: { value: "Release" },
  });
  fireEvent.click(button("Save changes"));
  expect(save).toHaveBeenCalledExactlyOnceWith({
    name: "Release",
    status: "in-progress",
    projectId: "web",
  });
});
it("uses Orca's next tier after every base name is reserved", () => {
  const pool = [
    ...MARINE_CREATURE_NAMES_PRIMARY,
    ...MARINE_CREATURE_NAMES_SECONDARY,
  ];
  expect(selectSuggestedCreatureName(pool, () => 0)).toEqual(
    pool[0]!.toLowerCase() + "-2",
  );
});
it("orders recent, then never-visited workspaces by activity with natural tie breaking", () => {
  const other = (name: string, lastActivityAt: number): WorkspaceEntry => ({
    id: name,
    name,
    lastActivityAt,
    status: "todo",
  });
  expect(
    orderWorkspaceChoices([
      ...entries,
      other("Site 10", 400),
      other("Site 2", 400),
      other("Site 1", 300),
    ]).map((item) => item.name),
  ).toEqual(["Documentation", "Launch", "Site 2", "Site 10", "Site 1"]);
});
it("groups by status and places unlinked projects last without exposing foreign project names", () => {
  const foreign = { ...docs, projectId: "private" };
  expect(
    groupWorkspaceEntries(
      [foreign, launch, earlier],
      "workspace-status",
      projects,
    ).map((g) => g.title),
  ).toEqual(["In progress", "In review"]);
  expect(
    groupWorkspaceEntries([foreign, launch, earlier], "project", projects).map(
      (g) => g.title,
    ),
  ).toEqual(["Website", "No project"]);
});
it("cycles pinned then grouped rows and ignores pins to archived and other resources", () => {
  const mixed = [
    ...entries,
    { ...docs, name: "Absolute", id: "third", status: "todo" as const },
  ];
  const pinned = ["local:archive", "agent:123", "local:two"];
  expect(
    workspaceNavigationOrder(mixed, "workspace-status", projects, {
      pinned,
      sort: "default",
    }).map((item) => item.id),
  ).toEqual(["two", "third", "one"]);
  expect(
    workspaceNavigationOrder(mixed, "none", projects, {
      pinned: [],
      sort: "name",
    }).map((item) => item.id),
  ).toEqual(["third", "two", "one"]);
});
function palette() {
  const onOpen = vi.fn(),
    onRestore = vi.fn(),
    onCreate = vi.fn();
  render(
    <WorkspaceJumpPalette
      current="one"
      entries={entries}
      projects={projects}
      onOpen={onOpen}
      onRestore={onRestore}
      onCreate={onCreate}
      onClose={vi.fn()}
    />,
  );
  const input = screen.getByPlaceholderText("Search workspaces and projects");
  const search = (value: string) =>
    fireEvent.change(input, { target: { value } });
  const enter = () => fireEvent.keyDown(input, { key: "Enter", code: "Enter" });
  return { onOpen, onRestore, onCreate, search, enter };
}
it("quick-switches to the last other workspace on Enter", async () => {
  const { onOpen, enter } = palette();
  expect(screen.queryByText("Launch")).toBeNull();
  await waitFor(() =>
    expect(
      document.querySelector("[cmdk-item][aria-selected=true]")?.textContent,
    ).toContain("Documentation"),
  );
  enter();
  expect(onOpen).toHaveBeenCalledExactlyOnceWith("two");
});
it("finds the active workspace by project and status, ahead of New workspace", async () => {
  const { search, enter, onOpen, onCreate } = palette();
  search("web progress");
  await waitFor(() =>
    expect(
      document.querySelector("[cmdk-item][aria-selected=true]")?.textContent,
    ).toContain("Launch"),
  );
  enter();
  expect(onOpen).toHaveBeenCalledExactlyOnceWith("one");
  expect(onCreate).not.toHaveBeenCalled();
});
it("restores archives and carries unmatched input to the composer", async () => {
  const { search, onRestore, onCreate } = palette();
  search("design");
  fireEvent.click(await screen.findByText("Restore Design"));
  expect(onRestore).toHaveBeenCalledExactlyOnceWith("archive");
  search("Fresh");
  fireEvent.click(await screen.findByText("New workspace “Fresh”"));
  expect(onCreate).toHaveBeenCalledExactlyOnceWith("Fresh");
});
it("adopts linked source names until a person chooses their own, and blocks duplicate submissions", () => {
  const common = { entries, projects, onClose: vi.fn(), onSave: vi.fn() };
  const view = render(<WorkspaceComposer {...common} sourceName="Website" />);
  const field = () =>
    screen.getByRole("textbox", { name: "Workspace name" }) as HTMLInputElement;
  expect(field().value).toBe("Website");
  view.rerender(<WorkspaceComposer {...common} sourceName="fix/search" />);
  expect(field().value).toBe("fix/search");
  fireEvent.change(field(), { target: { value: "Search update" } });
  view.rerender(
    <WorkspaceComposer {...common} sourceName="fix/search-ui" busy />,
  );
  expect(field().value).toBe("Search update");
  expect(field().disabled).toBe(true);
  fireEvent.click(button("Create workspace"));
  expect(common.onSave).not.toHaveBeenCalled();
});

it("switches directly to a live agent by name without exposing private IDs or archived sessions", async () => {
  const jump = vi.fn(),
    visit = vi.fn();
  const live = {
    id: "private-session",
    label: "Rebuild",
    agent: "codex",
    state: "working" as const,
  };
  const activity = new Map([
    [launch.id, { sessions: [live] }],
    [earlier.id, { sessions: [{ ...live, label: "Old session" }] }],
  ]);
  render(
    <WorkspaceJumpPalette
      entries={entries}
      projects={projects}
      activity={activity}
      current={launch.id}
      onOpenSession={jump}
      onOpen={visit}
      onRestore={vi.fn()}
      onCreate={vi.fn()}
      onClose={vi.fn()}
    />,
  );
  expect(screen.queryByText("Old session")).toBeNull();
  const input = screen.getByPlaceholderText("Search workspaces and projects");
  fireEvent.change(input, { target: { value: "private-session" } });
  await waitFor(() => expect(screen.queryByText("Rebuild")).toBeNull());
  fireEvent.change(input, { target: { value: "codex" } });
  fireEvent.click(await screen.findByText("Rebuild"));
  expect(jump).toHaveBeenCalledExactlyOnceWith("one", "private-session");
  expect(visit).not.toHaveBeenCalled();
});
