import { expect, it } from "vitest";
import {
  groupWorkspaceEntries,
  orderWorkspaceChoices,
  workspaceNavigationOrder,
  type WorkspaceEntry,
} from "../desktop/src/navigation/workspaces/workspaceModel";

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
