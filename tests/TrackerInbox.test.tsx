import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  TrackerInbox,
  type TrackerRecord,
  type TrackerProject,
} from "../desktop/src/navigation/workbench/TrackerInbox";
import { trackerGroups } from "@misty-ui/shared/navigation/workbench/trackerGroups";
import { viewFilters } from "@misty-ui/shared/navigation/workbench/trackerViews";
import { menuClosed } from "./menuClosed";
afterEach(cleanup);
const row = (
  number: number,
  patch: Partial<TrackerRecord> = {},
): TrackerRecord => ({
  number,
  title: "Título " + number,
  author: "alex",
  headBranch: "feature",
  state: "open",
  url: "https://github.com/org/repo/pull/" + number,
  labels: ["bug"],
  people: [],
  createdAt: "2026-01-02",
  updatedAt: "2026-02-03",
  isDraft: false,
  ...patch,
});
function project(
  id: string,
  viewer: string | null,
  items: TrackerRecord[],
): TrackerProject {
  return {
    projectId: id,
    project: id,
    repository: "github.com/org/" + id,
    viewer,
    items,
  };
}
const filters = {
  query: "",
  label: "",
  person: "",
  involvement: "all",
  order: "involvement",
  draft: "",
};
it("uses the right login for each project and never treats an unknown viewer as the author", () => {
  const projects = [
    project("one", "Alex", [row(1, { people: ["Alex"] })]),
    project("two", "jules", [row(1, { people: ["JULES"] })]),
    project("three", null, [row(1, { author: "" })]),
  ];
  const groups = trackerGroups(projects, filters);
  expect(groups.map((g) => [g.key, g.entries[0]?.projectId])).toEqual([
    ["authored", "one"],
    ["reviewRequested", "two"],
    ["others", "three"],
  ]);
  expect(
    trackerGroups(projects, {
      ...filters,
      involvement: "reviewing",
      query: "jules bug",
    }).flatMap((g) => g.entries.map((e) => e.projectId)),
  ).toEqual(["two"]);
});
it("ranks exact numbers, folds accents and searches project, branch, assignee and label", () => {
  const projects = [
    project("sky", null, [
      row(42, { updatedAt: "2026-04-04" }),
      row(4, { people: ["a"] }),
    ]),
  ];
  const results = (query: string) =>
    trackerGroups(projects, { ...filters, query }).flatMap((g) =>
      g.entries.map((r) => r.number),
    );
  expect(results("#4")).toEqual([4, 42]);
  expect(results("sky titulo 4 feature BUG")).toEqual([42, 4]);
  expect(
    trackerGroups(projects, {
      ...filters,
      person: "a",
      label: "bug",
    })[0]?.entries.map((e) => e.number),
  ).toEqual([4]);
});
it("paginates across groups and opens by project plus canonical URL, including keyboard users", () => {
  const onOpen = vi.fn();
  const items = Array.from({ length: 26 }, (_, i) =>
    row(i + 1, { people: ["me"] }),
  );
  render(
    <TrackerInbox
      onOpen={onOpen}
      source="issues"
      projects={[project("blue", "me", items)]}
      problems={[]}
      pending={0}
      filter="closed"
      onFilter={vi.fn()}
      onProject={vi.fn()}
      onRetry={vi.fn()}
    />,
  );
  expect(screen.getByText("Assigned to me")).toBeTruthy();
  expect(screen.queryByText("Título 26")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  expect(screen.getByText("Título 26")).toBeTruthy();
  const search = screen.getByPlaceholderText("Search issues");
  fireEvent.keyDown(search, { key: "Enter", isComposing: true });
  expect(onOpen).not.toHaveBeenCalled();
  fireEvent.keyDown(search, { key: "Enter" });
  expect(onOpen).toHaveBeenCalledWith({
    filter: "closed",
    projectId: "blue",
    number: 26,
    url: items[25]!.url,
  });
  fireEvent.change(search, { target: { value: "Titulo 3" } });
  expect(screen.getByText("Título 3")).toBeTruthy();
  fireEvent.keyDown(search, { key: "ArrowDown" });
  expect(document.activeElement?.textContent).toContain("Título 3");
});

it("offers provider pagination alongside local pages even when a search matches nothing yet", () => {
  const onLoadMore = vi.fn();
  const onRefresh = vi.fn();
  const props = {
    source: "issues" as const,
    filter: "open" as const,
    pending: 0,
    projects: [
      {
        ...project(
          "blue",
          "me",
          Array.from({ length: 50 }, (_, i) => row(i + 1)),
        ),
        next: "cursor",
      },
    ],
    problems: [],
    onFilter: vi.fn(),
    onOpen: vi.fn(),
    onProject: vi.fn(),
    onRetry: vi.fn(),
    onLoadMore,
    onRefresh,
  };
  const { rerender } = render(<TrackerInbox {...props} />);
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  expect(onLoadMore).not.toHaveBeenCalled();
  fireEvent.change(screen.getByPlaceholderText("Search issues"), {
    target: { value: "unloaded" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Load more issues" }));
  expect(onLoadMore).toHaveBeenCalledTimes(1);
  rerender(<TrackerInbox {...props} pending={1} />);
  fireEvent.click(screen.getByRole("button", { name: "Load more issues" }));
  expect(onLoadMore).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "Refresh issues" }));
  expect(onRefresh).toHaveBeenCalledTimes(1);
  expect(screen.getByDisplayValue("unloaded")).toBeTruthy();
});

it("applies every selected label and keeps hidden projects out of the active scan", async () => {
  const onScan = vi.fn();
  render(
    <TrackerInbox
      source="issues"
      filter="open"
      pending={0}
      projects={[
        project("red", "me", [row(1), row(2, { labels: ["bug", "urgent"] })]),
        project("blue", "me", [row(3, { labels: ["urgent"] })]),
      ]}
      problems={[]}
      onFilter={vi.fn()}
      onScan={onScan}
      onOpen={vi.fn()}
      onProject={vi.fn()}
      onRetry={vi.fn()}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Filters" }));
  const menu = (name: string) =>
    fireEvent.keyDown(screen.getByRole("button", { name }), { key: "Enter" });
  menu("Labels");
  fireEvent.click(
    await screen.findByRole("menuitemcheckbox", { name: "urgent" }),
  );
  fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "bug" }));
  expect(screen.queryByText("Título 1")).toBeNull();
  expect(screen.getByText("Título 2")).toBeTruthy();
  expect(screen.queryByText("Título 3")).toBeNull();
  fireEvent.keyDown(screen.getByRole("menu", { name: "Labels" }), {
    key: "Escape",
  });
  await menuClosed();
  menu("Teams");
  fireEvent.click(await screen.findByRole("menuitemcheckbox", { name: "red" }));
  expect(onScan).toHaveBeenLastCalledWith(
    expect.objectContaining({ active: true, hiddenProjects: ["red"] }),
  );
  expect(screen.queryByText("Título 2")).toBeNull();
});

it("reads old saved labels, distinguishes author from reviewer and ignores label order", () => {
  const legacy = viewFilters({ ...filters, state: "open", label: "bug" });
  expect(legacy.labels).toEqual(["bug"]);
  const list = [
    project("red", "me", [
      row(1, { author: "Alex", labels: ["bug", "frontend"] }),
      row(2, { author: "sam", labels: ["bug", "frontend"], people: ["Alex"] }),
    ]),
  ];
  const entries = trackerGroups(list, {
    ...legacy,
    author: "alex",
    labels: ["frontend", "bug"],
  }).flatMap((group) => group.entries);
  expect(entries.map((item) => item.number)).toEqual([1]);
});
