import { useState } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  FloatingTerminalPanel,
  normalizeFloatingTerminalToggleLayout,
  type FloatingTerminalToggleLayout,
} from "../src/patterns/floating_terminal/FloatingTerminalPanel";
import { keepFloatingTerminalTriggerClear } from "../src/patterns/floating_terminal/trigger_position";
import { StatusBarSurface } from "../src/layout/StatusBarSurface";
import { MenuItem } from "../src/overlays/MenuItem";

beforeEach(() => {
  vi.stubGlobal("innerWidth", 1250);
  vi.stubGlobal("innerHeight", 800);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
const point = {
  pointerId: 2,
  button: 0,
  buttons: 1,
  clientX: 1190,
  clientY: 692,
};
const button = () => screen.getByRole("button", { name: "Toggle" });
const wrapper = () =>
  button().closest<HTMLElement>("[data-floating-terminal-toggle]")!;
const select = async (name: string) => {
  fireEvent.contextMenu(button());
  fireEvent.click(await screen.findByRole("menuitem", { name }));
};
function demo(floating = false) {
  const change = vi.fn(),
    hide = vi.fn(),
    reset = vi.fn();
  function Sample() {
    const [layout, setLayout] = useState<FloatingTerminalToggleLayout>({
      floating,
    });
    const [open, setOpen] = useState(false);
    return (
      <StatusBarSurface
        menu={<MenuItem label="Status bar menu" />}
        end={
          <FloatingTerminalPanel
            open={open}
            onOpenChange={setOpen}
            trigger={<button>Toggle</button>}
            toggle={{
              layout,
              onLayoutChange: (value) => {
                change(value);
                setLayout(value);
              },
              onHide: hide,
            }}
            onLayoutChange={reset}
            onExpand={vi.fn()}
          >
            Example
          </FloatingTerminalPanel>
        }
      />
    );
  }
  render(<Sample />);
  return { change, hide, reset };
}

it("isolates the button’s context menu and moves between the footer and a floating button", async () => {
  const { change, hide, reset } = demo();
  expect(wrapper().dataset.floatingTerminalToggle).toBe("status-bar");
  fireEvent.contextMenu(button());
  const move = await screen.findByRole("menuitem", {
    name: "Move to floating button",
  });
  expect(screen.queryByText("Status bar menu")).toBeNull();
  fireEvent.click(move);
  expect(wrapper().dataset.floatingTerminalToggle).toBe("floating");
  expect(change).toHaveBeenCalledWith({ floating: true });
  await select("Reset position and size");
  expect(reset).toHaveBeenCalledWith(undefined);
  await select("Move to status bar");
  expect(wrapper().dataset.floatingTerminalToggle).toBe("status-bar");
  await select("Hide floating terminal button");
  expect(hide).toHaveBeenCalledOnce();
});

it("moves only after a drag threshold, commits on release, and suppresses the resulting click", () => {
  const { change } = demo(true);
  expect(wrapper().style.left).toBe("1190px");
  fireEvent.pointerDown(button(), point);
  fireEvent.pointerMove(button(), { ...point, clientX: 1189 });
  expect(wrapper().style.left).toBe("1190px");
  fireEvent.pointerMove(button(), { ...point, clientX: 1120, clientY: 612 });
  expect(wrapper().style.left).toBe("1120px");
  expect(change).not.toHaveBeenCalled();
  fireEvent.pointerUp(button(), point);
  expect(change).toHaveBeenCalledWith({
    floating: true,
    position: {
      anchorX: "right",
      anchorY: "bottom",
      offsetX: 94,
      offsetY: 152,
    },
  });
  fireEvent.click(button());
  expect(screen.queryByRole("dialog")).toBeNull();
  vi.stubGlobal("innerWidth", 1350);
  fireEvent(window, new Event("resize"));
  expect(wrapper().style.left).toBe("1220px");
  fireEvent.click(button());
  expect(screen.getByRole("dialog")).toBeTruthy();
});

it("cancels an incomplete drag and supports keyboard adjustments", () => {
  const { change } = demo(true);
  fireEvent.pointerDown(button(), point);
  fireEvent.pointerMove(button(), { ...point, clientX: -200, clientY: -300 });
  expect(wrapper().style.left).toBe("8px");
  expect(wrapper().style.top).toBe("36px");
  fireEvent.pointerCancel(button(), point);
  expect(change).not.toHaveBeenCalled();
  expect(wrapper().style.left).toBe("1190px");
  fireEvent.keyDown(button(), {
    altKey: true,
    shiftKey: true,
    key: "ArrowLeft",
  });
  expect(wrapper().style.left).toBe("1174px");
});
it("stays clear of composer docks without overriding anchored preferences", () => {
  const dock = {
    top: 650,
    right: 1250,
    bottom: 785,
    left: 350,
    paneBottom: 800,
  };
  expect(
    keepFloatingTerminalTriggerClear({ left: 1190, top: 692 }, [dock]),
  ).toEqual({ left: 1190, top: 606 });
  expect(
    keepFloatingTerminalTriggerClear({ left: 1190, top: 692 }, [
      { ...dock, bottom: 708 },
    ]),
  ).toEqual({ left: 1190, top: 716 });
  expect(
    normalizeFloatingTerminalToggleLayout({
      floating: true,
      position: {
        anchorX: "left",
        anchorY: "bottom",
        offsetX: Infinity,
        offsetY: 0,
      },
    }),
  ).toEqual({ floating: true });
  expect(
    normalizeFloatingTerminalToggleLayout({ floating: "yes" }),
  ).toBeUndefined();
});
