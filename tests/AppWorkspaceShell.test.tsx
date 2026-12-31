import { createRef } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AppWorkspaceShell } from "../desktop/src/layout/AppWorkspaceShell";
import { PaneFrame } from "../desktop/src/layout/PaneFrame";
import { StatusBarSurface } from "../desktop/src/layout/StatusBarSurface";

afterEach(cleanup);

it("forwards native window attributes and preserves the grid and stacking order of pane layers", () => {
  const ref = createRef<HTMLElement>();
  const onPointerDown = vi.fn();
  render(
    <AppWorkspaceShell
      side="left"
      ref={ref}
      className="flex-1"
      style={{ gridColumn: 2 }}
      data-workspace-panes={1}
      data-shell-mode="workbench"
      onPointerDown={onPointerDown}
      header={
        <>
          <div data-tauri-drag-region="" style={{ gridColumn: 2, gridRow: 1 }}>Edge</div>
          <div style={{ gridColumn: "1 / -1", gridRow: 2 }}>Title</div>
        </>
      }
      navigation={<div style={{ gridColumn: 1, gridRow: 3 }}>Navigation</div>}
      statusBar={<StatusBarSurface style={{ gridColumn: "1 / -1", gridRow: 4 }} />}
    >
      <PaneFrame style={{ gridColumn: 2, gridRow: 3 }}>Pane</PaneFrame>
      <div style={{ gridColumn: "1 / -1", gridRow: 3 }}>Backdrop</div>
    </AppWorkspaceShell>,
  );
  const shell = ref.current!;
  expect(shell.dataset.tone).toBe("chrome");
  expect(shell.dataset.workspacePanes).toBe("1");
  expect(shell.dataset.shellMode).toBe("workbench");
  expect(shell.style.gridColumn).toBe("2");
  expect(shell.classList.contains("flex-1")).toBe(true);
  expect(shell.classList.contains("overflow-clip")).toBe(true);
  expect(shell.classList.contains("pb-[var(--pane-seam-top,0px)]")).toBe(false);
  expect(shell.classList.contains("grid-cols-[auto_minmax(0,1fr)]")).toBe(true);
  for (const label of ["Edge", "Title", "Navigation", "Pane", "Backdrop"]) {
    expect(screen.getByText(label).parentElement).toBe(shell);
  }
  const status = screen.getByRole("status");
  expect(status.parentElement).toBe(shell);
  expect(status.style.gridRow).toBe("4");
  expect(shell.hasAttribute("data-shell-card-no-status-bar")).toBe(false);
  fireEvent.pointerDown(screen.getByText("Edge"));
  expect(onPointerDown).toHaveBeenCalledOnce();
});

it("keeps a mounted pane when navigation changes sides and the status strip closes", () => {
  const view = (right: boolean) => (
    <AppWorkspaceShell side={right ? "right" : "left"} statusBar={!right && <StatusBarSurface />}>
      <PaneFrame style={{ gridColumn: right ? 1 : 2, gridRow: 3 }}>Editor</PaneFrame>
    </AppWorkspaceShell>
  );
  const { rerender } = render(view(false));
  const pane = screen.getByText("Editor");
  rerender(view(true));
  expect(screen.getByText("Editor")).toBe(pane);
  expect(pane.style.gridColumn).toBe("1");
  const shell = pane.parentElement!;
  expect(shell.classList.contains("grid-cols-[minmax(0,1fr)_auto]")).toBe(true);
  expect(shell.classList.contains("grid-rows-[auto_auto_minmax(0,1fr)_0px]")).toBe(true);
  expect(shell.hasAttribute("data-shell-card-no-status-bar")).toBe(true);
  expect(shell.classList.contains("pb-[var(--pane-seam-top,0px)]")).toBe(true);
  expect(screen.queryByRole("status")).toBeNull();
});
