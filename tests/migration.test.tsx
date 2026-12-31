import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  MigrationCard,
  MigrationDialog,
  TooltipProvider,
  type MigrationSourceItem,
} from "../src";

afterEach(cleanup);

const sampleSources: MigrationSourceItem[] = [
  {
    id: "cursor",
    title: "Cursor",
    subtitle: "Projects, composer history, and rules",
    mark: "cursor",
    badge: "3 found",
  },
  {
    id: "claude",
    title: "Claude Code",
    subtitle: "Resumable sessions and local projects",
    mark: "claude-color",
  },
];

describe("MigrationCard", () => {
  it("renders overlapping platform marks, copy, CTA, and dismiss button", () => {
    const onAction = vi.fn();
    const onDismiss = vi.fn();
    const { container } = render(
      <TooltipProvider>
        <MigrationCard
          marks={["cursor", "claude-color", "codex"]}
          title="Bring your projects to Misty"
          description="Import local repositories, sessions, and agent setup."
          ctaLabel="Import projects"
          badge="4 found"
          onAction={onAction}
          onDismiss={onDismiss}
        />
      </TooltipProvider>,
    );

    expect(screen.getByText("Bring your projects to Misty")).toBeTruthy();
    expect(screen.getByText("4 found")).toBeTruthy();
    expect(container.querySelectorAll('[data-slot="migration-card-marks"] > span').length).toBe(3);

    fireEvent.click(screen.getByRole("button", { name: "Import projects" }));
    expect(onAction).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("renders overflow +N pill when marks exceed available slots and omits dismiss button when unset", () => {
    const { container } = render(
      <TooltipProvider>
        <MigrationCard
          marks={["linear", "jira", "github", "gitlab", "trello", "asana", "notion", "todoist"]}
          title="Bring your tasks to Misty"
          description="Import issues cleanly."
          ctaLabel="Import tasks"
          onAction={() => {}}
        />
      </TooltipProvider>,
    );

    expect(container.querySelectorAll('[data-slot="migration-card-marks"] > span').length).toBe(6);
    expect(screen.getByText("+3")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Dismiss" })).toBeNull();
  });
});

describe("MigrationDialog", () => {
  it("renders Step 1 source picker and transitions to Step 2 with Back, Undo, Cancel, and Import", () => {
    const onSelectSource = vi.fn();
    const onOpenChange = vi.fn();
    const onConfirm = vi.fn();
    const onUndo = vi.fn();

    const { rerender } = render(
      <TooltipProvider>
        <MigrationDialog
          open
          onOpenChange={onOpenChange}
          title="Import projects"
          description="Select a tool to import from."
          contextBadge="Personal"
          sources={sampleSources}
          selectedSourceId={null}
          onSelectSource={onSelectSource}
          onConfirm={onConfirm}
        />
      </TooltipProvider>,
    );

    expect(screen.getByText("Import projects")).toBeTruthy();
    expect(screen.getByText("3 found")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Cursor/i }));
    expect(onSelectSource).toHaveBeenCalledWith("cursor");

    rerender(
      <TooltipProvider>
        <MigrationDialog
          open
          onOpenChange={onOpenChange}
          title="Import projects"
          sources={sampleSources}
          selectedSourceId="cursor"
          onSelectSource={onSelectSource}
          confirmLabel="Import"
          onConfirm={onConfirm}
          onUndo={onUndo}
        >
          <div>Preview items ready</div>
        </MigrationDialog>
      </TooltipProvider>,
    );

    expect(screen.getByText("Preview items ready")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Import" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Undo import" }));
    expect(onUndo).toHaveBeenCalledTimes(1);

    const backButtons = screen.getAllByRole("button", { name: "Back" });
    fireEvent.click(backButtons[backButtons.length - 1]!);
    expect(onSelectSource).toHaveBeenCalledWith(null);
  });
});
