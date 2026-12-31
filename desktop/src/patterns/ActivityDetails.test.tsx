import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ActivityDetailsMenu, ActivityMachineLoad } from "./ActivityDetails";
import { TooltipProvider } from "../overlays/Tooltip";

afterEach(cleanup);

it("can show a hidden section, move it and restore defaults with every section hidden", () => {
  const onVisibility = vi.fn();
  const onMove = vi.fn();
  const onReset = vi.fn();
  render(
    <TooltipProvider>
      <ActivityDetailsMenu
        items={[
          { id: "session", label: "Session", visible: false },
          { id: "machine", label: "Machine load", visible: false },
        ]}
        onVisibility={onVisibility}
        onMove={onMove}
        onReset={onReset}
      />
    </TooltipProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Edit sections" }));
  fireEvent.click(screen.getByRole("button", { name: "Show Machine load" }));
  expect(onVisibility).toHaveBeenCalledWith("machine", true);
  fireEvent.keyDown(screen.getByRole("button", { name: "Show Machine load" }), {
    key: "ArrowUp",
    altKey: true,
    shiftKey: true,
  });
  expect(onMove).toHaveBeenCalledWith("machine", "session");
  fireEvent.click(screen.getByRole("button", { name: "Reset sections" }));
  expect(onReset).toHaveBeenCalledOnce();
});

it("shows usage as an accessible percentage and removes stale meters on error", () => {
  const node = (busy: boolean) => (
    <TooltipProvider>
      <ActivityMachineLoad
        computer="This computer"
        rows={
          busy
            ? [{ label: "CPU", share: 0.376, detail: "4 logical processors" }]
            : []
        }
        unavailable={!busy}
      />
    </TooltipProvider>
  );
  const view = render(node(true));
  expect(
    screen.getByRole("meter", { name: "CPU" }).getAttribute("aria-valuenow"),
  ).toBe("38");
  view.rerender(node(false));
  expect(screen.queryByRole("meter")).toBeNull();
  expect(screen.getByRole("status").textContent).toContain("unavailable");
});
