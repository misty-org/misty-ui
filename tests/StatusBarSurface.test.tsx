import { createPortal } from "react-dom";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Button } from "../desktop/src/controls/Button";
import { StatusBarSurface } from "../desktop/src/layout/StatusBarSurface";
import { CustomizableBar } from "../desktop/src/patterns/CustomizableBar";

afterEach(cleanup);

it("keeps two named toolbars usable in a compact status bar at the requested grid position", () => {
  const select = vi.fn();
  const toolbar = (label: string) => (
    <CustomizableBar
      label={label}
      axis="x"
      items={{
        action: {
          label,
          node: <Button onClick={() => select(label)}>{label}</Button>,
        },
      }}
      layout={{ order: ["action"], hidden: [] }}
      onChange={vi.fn()}
      onReset={vi.fn()}
    />
  );
  render(
    <StatusBarSurface
      className="col-span-full"
      style={{ gridRow: 4 }}
      start={toolbar("Workspace")}
      end={toolbar("Machine")}
    />,
  );
  const status = screen.getByRole("status", { name: "Status bar" });
  expect(status.style.gridRow).toBe("4");
  expect(status.classList.contains("col-span-full")).toBe(true);
  expect(status.getAttribute("aria-live")).toBe("off");
  for (const label of ["Workspace", "Machine"]) {
    const button = screen.getByRole("button", { name: label });
    expect(screen.getByRole("toolbar", { name: label }).contains(button)).toBe(
      true,
    );
    expect(button.getAttribute("data-size")).toBe("sm");
    fireEvent.click(button);
    expect(select).toHaveBeenLastCalledWith(label);
  }
});

it("scrolls only the overflowing group and keeps horizontal trackpad input native", () => {
  render(
    <StatusBarSurface aria-label="Window bar" start="Branch" end="Terminal" />,
  );
  const status = screen.getByRole("status", { name: "Window bar" });
  const [start, end] = Array.from(status.children);
  for (const group of [start, end]) {
    Object.defineProperties(group, {
      clientWidth: { value: 80 },
      scrollWidth: { value: 320 },
    });
  }
  fireEvent.wheel(screen.getByText("Branch"), { deltaY: 16 });
  expect(start.scrollLeft).toBe(16);
  expect(end.scrollLeft).toBe(0);
  fireEvent.wheel(screen.getByText("Terminal"), { deltaY: 2, deltaMode: 1 });
  expect(end.scrollLeft).toBe(32);
  fireEvent.wheel(screen.getByText("Branch"), { deltaX: 15, deltaY: 1 });
  expect(start.scrollLeft).toBe(16);
});

it("keeps the visibility menu out of portalled panels", async () => {
  render(
    <StatusBarSurface
      menu={<span>Visibility</span>}
      usage={
        <>{createPortal(<span>Agent details</span>, document.body)}Usage</>
      }
      end="Ports"
      attention="Updates"
    />,
  );
  fireEvent.contextMenu(screen.getByText("Agent details"));
  expect(screen.queryByText("Visibility")).toBeNull();
  fireEvent.contextMenu(screen.getByText("Ports"));
  expect(await screen.findByText("Visibility")).toBeTruthy();
});
