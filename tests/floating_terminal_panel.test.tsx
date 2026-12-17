import { useState } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  FloatingTerminalPanel,
  normalizeFloatingTerminalLayout,
  type FloatingTerminalLayout,
} from "../src/patterns/floating_terminal/FloatingTerminalPanel";
import { resolveFloatingTerminalPanelBounds } from "../src/patterns/floating_terminal/panel_bounds";

beforeEach(() => {
  vi.stubGlobal("innerWidth", 1250);
  vi.stubGlobal("innerHeight", 800);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function demo() {
  const change = vi.fn();
  function Example() {
    const [layout, setLayout] = useState<FloatingTerminalLayout>();
    const [open, setOpen] = useState(true);
    return (
      <FloatingTerminalPanel
        open={open}
        onOpenChange={setOpen}
        layout={layout}
        onLayoutChange={(value) => {
          setLayout(value);
          change(value);
        }}
        trigger={<button>Toggle</button>}
        onExpand={vi.fn()}
      >
        <div className="xterm">
          <textarea aria-label="Console" className="xterm-helper-textarea" />
        </div>
      </FloatingTerminalPanel>
    );
  }
  render(<Example />);
  const panel = screen.getByRole("dialog");
  const handle = panel.querySelector("[data-floating-terminal-drag-handle]")!;
  return { change, panel, handle };
}
const start = {
  pointerId: 7,
  clientX: 400,
  clientY: 150,
  button: 0,
  buttons: 1,
};
it("switches terminal clients from the title without dragging or expanding", () => {
  const onChange = vi.fn();
  const expand = vi.fn();
  const layout = vi.fn();
  render(
    <FloatingTerminalPanel
      open
      onOpenChange={vi.fn()}
      workspace={{ value: "shells", onChange }}
      onLayoutChange={layout}
      onExpand={expand}
    >
      Session
    </FloatingTerminalPanel>,
  );
  const herdr = screen.getByRole("radio", { name: "Herdr" });
  expect(
    screen.getByRole("radio", { name: "Shells", checked: true }),
  ).toBeTruthy();
  fireEvent.pointerDown(herdr, start);
  fireEvent.pointerMove(herdr, { ...start, clientX: 500 });
  fireEvent.pointerUp(herdr, start);
  fireEvent.click(herdr);
  expect(onChange).toHaveBeenCalledExactlyOnceWith("herdr");
  expect(layout).not.toHaveBeenCalled();
  expect(expand).not.toHaveBeenCalled();
  vi.stubGlobal("innerWidth", 295);
  fireEvent(window, new Event("resize"));
  expect(
    screen.getByRole("radio", { name: "Herdr" }).getAttribute("aria-label"),
  ).toBe("Herdr");
});
it("moves only on the title surface and anchors once on release", () => {
  const { change, panel, handle } = demo();
  expect(panel.style.left).toBe("306px");
  fireEvent.pointerDown(handle, start);
  fireEvent.pointerMove(handle, { ...start, clientX: 300, clientY: 100 });
  expect(panel.style.left).toBe("206px");
  expect(change).not.toHaveBeenCalled();
  fireEvent.pointerUp(handle, start);
  expect(change.mock.calls).toEqual([
    [
      {
        maximized: false,
        bounds: {
          anchorX: "right",
          anchorY: "top",
          width: 920,
          height: 560,
          offsetX: 124,
          offsetY: 106,
        },
      },
    ],
  ]);
  vi.stubGlobal("innerWidth", 1450);
  fireEvent(window, new Event("resize"));
  expect(panel.style.left).toBe("406px");
  fireEvent.doubleClick(
    screen.getByRole("button", { name: "Open in Terminal mode" }),
  );
  expect(change).toHaveBeenCalledTimes(1);
});
it("resizes, maximizes then restores the saved rectangle without unmounting its shell", () => {
  const { change, panel, handle } = demo();
  const corner = panel.querySelector('[data-floating-terminal-resize="se"]')!;
  const consoleBox = screen.getByRole("textbox");
  fireEvent.pointerDown(corner, start);
  fireEvent.pointerMove(corner, { ...start, clientX: 180, clientY: 60 });
  expect(panel.style.width).toBe("700px");
  fireEvent.pointerUp(corner, start);
  expect(change).toHaveBeenCalledTimes(1);
  fireEvent.doubleClick(handle);
  expect(panel.style.width).toBe("1226px");
  expect(panel.querySelector("[data-floating-terminal-resize]")).toBeNull();
  fireEvent.click(
    screen.getByRole("button", { name: "Restore floating terminal" }),
  );
  expect(panel.style.width).toBe("700px");
  expect(screen.getByRole("textbox")).toBe(consoleBox);
  fireEvent.click(
    screen.getByRole("button", { name: "Reset floating terminal layout" }),
  );
  expect(panel.style.width).toBe("920px");
  expect(change.mock.lastCall).toEqual([undefined]);
});
it("keeps the terminal open for shell Escape but allows closing from the controls", () => {
  const { panel } = demo();
  fireEvent.keyDown(screen.getByRole("textbox"), { key: "Escape" });
  expect(screen.getByRole("dialog")).toBe(panel);
  fireEvent.click(
    screen.getByRole("button", { name: "Close floating terminal" }),
  );
  expect(screen.queryByRole("dialog")).toBeNull();
});
it("rejects malformed settings and fits restored panels below the title bar on narrow windows", () => {
  expect(
    normalizeFloatingTerminalLayout({
      maximized: false,
      bounds: { width: Infinity },
    }),
  ).toBeUndefined();
  vi.stubGlobal("innerWidth", 340);
  vi.stubGlobal("innerHeight", 290);
  const layout = normalizeFloatingTerminalLayout({
    maximized: false,
    bounds: {
      anchorX: "right",
      anchorY: "bottom",
      offsetX: 14,
      offsetY: 25,
      width: 940,
      height: 680,
      cwd: "private",
    },
  });
  expect(layout?.bounds).not.toHaveProperty("cwd");
  expect(resolveFloatingTerminalPanelBounds(layout)).toEqual({
    left: 8,
    top: 36,
    width: 324,
    height: 246,
  });
});
