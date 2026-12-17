import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "../../overlays/Tooltip";
import {
  WorkspaceMaintenance,
  describeMaintenance,
  type MaintenanceEntry,
  type MaintenanceGit,
} from "./WorkspaceMaintenance";

afterEach(() => {
  cleanup();
});

const cleanWorktree: MaintenanceGit = {
  worktree: true,
  changed: 0,
  untracked: 0,
  conflicts: 0,
  detached: false,
  ahead: 0,
  operation: false,
  locked: false,
  isProjectRoot: false,
  writable: true,
};

function makeRow(
  id: string,
  overrides: Partial<MaintenanceEntry> = {},
): MaintenanceEntry {
  return {
    entry: {
      id,
      name: "Workspace " + id,
      status: "todo",
      lastActivityAt: Date.now() - 35 * 86_400_000,
    },
    active: false,
    pinned: false,
    shared: false,
    git: cleanWorktree,
    drafts: 0,
    chatDraft: false,
    sessions: { shells: 0, agents: 0, clients: 0 },
    ports: 0,
    ...overrides,
  };
}

describe("WorkspaceMaintenance", () => {
  it("computes blockers for locked, unwritable, listening ports, and project roots", () => {
    const now = Date.now();
    const locked = describeMaintenance(
      makeRow("a", { git: { ...cleanWorktree, locked: true } }),
      now,
    );
    expect(locked.canRemoveWorktree).toBe(false);
    expect(locked.warnings).toContain("Worktree locked");

    const unwritable = describeMaintenance(
      makeRow("b", { git: { ...cleanWorktree, writable: false } }),
      now,
    );
    expect(unwritable.canRemoveWorktree).toBe(false);
    expect(unwritable.warnings).toContain("Folder not writable");

    const ports = describeMaintenance(makeRow("c", { ports: 2 }), now);
    expect(ports.canRemoveWorktree).toBe(false);
    expect(ports.canArchive).toBe(false);
    expect(ports.warnings).toContain("2 listening ports");

    const root = describeMaintenance(
      makeRow("d", { git: { ...cleanWorktree, isProjectRoot: true } }),
      now,
    );
    expect(root.canRemoveWorktree).toBe(false);
    expect(root.canArchive).toBe(true);
    expect(root.defaultAction).toBe("archive");
  });

  it("groups by project, confirms before running, and never displays raw stale paths", () => {
    const onRun = vi.fn();
    render(
      <TooltipProvider>
        <WorkspaceMaintenance
          rows={[
            makeRow("a", { project: "Alpha" }),
            makeRow("b", { project: "Beta", pinned: true }),
          ]}
          staleWorktrees={[
            {
              id: "stale-1",
              name: "old-branch",
              repoRoot: "/secret/repo",
              path: "/secret/repo-old",
              project: "Alpha",
            },
          ]}
          now={Date.now()}
          busy={false}
          onRefresh={vi.fn()}
          onOpen={vi.fn()}
          onRun={onRun}
          onBoard={vi.fn()}
          onClose={vi.fn()}
        />
      </TooltipProvider>,
    );

    expect(screen.getByText("Alpha")).toBeTruthy();
    expect(screen.getByText("Beta")).toBeTruthy();
    expect(document.body.textContent).not.toContain("/secret/");

    const pinnedBox = screen.getByRole("checkbox", {
      name: "Select workspace Workspace b",
    }) as HTMLButtonElement;
    expect(pinnedBox.disabled).toBe(true);

    fireEvent.click(
      screen.getByRole("checkbox", { name: "Select workspace Workspace a" }),
    );
    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "Select stale worktree old-branch",
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Review cleanup (2)" }));
    expect(screen.getByText("Confirm workspace cleanup")).toBeTruthy();
    expect(onRun).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Confirm cleanup" }));
    expect(onRun).toHaveBeenCalledWith([
      { kind: "workspace", id: "a", action: "remove-worktree" },
      { kind: "stale", id: "stale-1", action: "prune-stale" },
    ]);
  });

  it("blocks close while running and sorts failed/kept rows first when settled", () => {
    const onClose = vi.fn();
    const onCancel = vi.fn();
    const { rerender } = render(
      <TooltipProvider>
        <WorkspaceMaintenance
          rows={[makeRow("a")]}
          now={Date.now()}
          busy={false}
          running
          run={[
            {
              id: "a",
              kind: "workspace",
              name: "Workspace a",
              action: "remove-worktree",
              status: "running",
            },
          ]}
          onRefresh={vi.fn()}
          onOpen={vi.fn()}
          onCancel={onCancel}
          onBoard={vi.fn()}
          onClose={onClose}
        />
      </TooltipProvider>,
    );

    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledOnce();

    rerender(
      <TooltipProvider>
        <WorkspaceMaintenance
          rows={[makeRow("a")]}
          now={Date.now()}
          busy={false}
          running={false}
          run={[
            {
              id: "a",
              kind: "workspace",
              name: "Clean Done",
              action: "remove-worktree",
              status: "done",
            },
            {
              id: "b",
              kind: "workspace",
              name: "Kept Dirty",
              action: "remove-worktree",
              status: "kept",
              reason: "Worktree state changed since review.",
            },
            {
              id: "c",
              kind: "workspace",
              name: "Failed Item",
              action: "remove-worktree",
              status: "failed",
              reason: "Could not remove linked worktree.",
            },
          ]}
          onRefresh={vi.fn()}
          onOpen={vi.fn()}
          onClearRun={vi.fn()}
          onBoard={vi.fn()}
          onClose={onClose}
        />
      </TooltipProvider>,
    );

    const text = document.body.textContent!;
    expect(text.indexOf("Failed Item")).toBeLessThan(text.indexOf("Kept Dirty"));
    expect(text.indexOf("Kept Dirty")).toBeLessThan(text.indexOf("Clean Done"));
  });
});
