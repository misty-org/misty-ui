import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FloatingPip, type FloatingPipProps } from "./FloatingPip";

let captured = false;

const define = (name: string, get: (this: HTMLElement) => unknown) =>
  Object.defineProperty(HTMLElement.prototype, name, { configurable: true, get });

beforeEach(() => {
  captured = false;
  define("offsetParent", function () {
    return this.dataset.slot === "floating-pip" && this.parentElement?.dataset.box !== undefined ? this.parentElement : null;
  });
  define("offsetWidth", function () {
    return this.dataset.slot === "floating-pip" ? 288 : 0;
  });
  define("offsetHeight", function () {
    return this.dataset.slot === "floating-pip" ? 180 : 0;
  });
  define("offsetLeft", () => 0);
  define("offsetTop", () => 0);
  define("clientWidth", function () {
    return this.dataset.box !== undefined ? 800 : 0;
  });
  define("clientHeight", function () {
    return this.dataset.box !== undefined ? 600 : 0;
  });
  HTMLElement.prototype.setPointerCapture = vi.fn(() => {
    captured = true;
  });
  HTMLElement.prototype.hasPointerCapture = vi.fn(() => captured);
  HTMLElement.prototype.releasePointerCapture = vi.fn(() => {
    captured = false;
  });
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    if (this.dataset.header !== undefined) return new DOMRect(0, 0, 800, 40);
    return new DOMRect(0, 0, 800, 600);
  });
});

afterEach(() => {
  cleanup();
  for (const name of ["offsetParent", "offsetWidth", "offsetHeight", "offsetLeft", "offsetTop", "clientWidth", "clientHeight"]) {
    delete (HTMLElement.prototype as unknown as Record<string, unknown>)[name];
  }
});

function pip(props: Partial<FloatingPipProps> = {}) {
  const handlers = { onCornerChange: vi.fn(), onOpen: vi.fn(), onDock: vi.fn() };
  const view = render(
    <div data-box="">
      <div data-header="" className="header" />
      <FloatingPip
        label="Agent browser"
        picture={<span />}
        corner="bottom-right"
        openLabel="Open the agent browser"
        {...handlers}
        {...props}
      />
    </div>,
  );
  return { ...handlers, ...view, frame: screen.getByRole("group", { name: "Agent browser" }) };
}

const at = (frame: HTMLElement) => frame.style.transform;

describe("FloatingPip", () => {
  it("rests in its corner, clear of the container's edges", () => {
    const { frame, rerender, onCornerChange, onOpen } = pip();
    expect(at(frame)).toBe("translate(500px, 408px)");
    rerender(
      <div data-box="">
        <FloatingPip
          label="Agent browser"
          picture={<span />}
          corner="top-left"
          openLabel="Open"
          onCornerChange={onCornerChange}
          onOpen={onOpen}
        />
      </div>,
    );
    expect(at(screen.getByRole("group", { name: "Agent browser" }))).toBe("translate(12px, 12px)");
  });

  it("keeps clear of a header floating over the container's top", () => {
    const { frame } = pip({ corner: "top-right", clearOf: ".header" });
    expect(at(frame)).toBe("translate(500px, 52px)");
  });

  it("opens on a press that isn't a drag", () => {
    const { frame, onOpen, onCornerChange } = pip();
    fireEvent.pointerDown(frame, { button: 0, pointerId: 1, clientX: 510, clientY: 420 });
    fireEvent.pointerMove(frame, { pointerId: 1, clientX: 512, clientY: 421 });
    fireEvent.pointerUp(frame, { pointerId: 1, clientX: 512, clientY: 421 });
    expect(onOpen).toHaveBeenCalledOnce();
    expect(onCornerChange).not.toHaveBeenCalled();
    expect(HTMLElement.prototype.releasePointerCapture).toHaveBeenCalledWith(1);
  });

  it("opens from the keyboard but leaves a pointer's click to the press", () => {
    const { onOpen } = pip();
    const open = screen.getByRole("button", { name: "Open the agent browser" });
    fireEvent.click(open, { detail: 1 });
    expect(onOpen).not.toHaveBeenCalled();
    fireEvent.click(open, { detail: 0 });
    expect(onOpen).toHaveBeenCalledOnce();
  });

  it("follows a drag and glides to the nearest corner when let go", () => {
    const { frame, onCornerChange, onOpen } = pip();
    fireEvent.pointerDown(frame, { button: 0, pointerId: 1, clientX: 510, clientY: 420 });
    fireEvent.pointerMove(frame, { pointerId: 1, clientX: 520, clientY: 430 });
    expect(frame.hasAttribute("data-dragging")).toBe(true);
    expect(at(frame)).toBe("translate(510px, 418px)");
    fireEvent.pointerMove(frame, { pointerId: 1, clientX: -500, clientY: 5000 });
    expect(at(frame)).toBe("translate(0px, 420px)");
    fireEvent.pointerUp(frame, { pointerId: 1, clientX: -500, clientY: 5000 });
    expect(onCornerChange).toHaveBeenCalledWith("bottom-left");
    expect(onOpen).not.toHaveBeenCalled();
    expect(frame.hasAttribute("data-dragging")).toBe(false);
    fireEvent.transitionEnd(frame);
  });

  it("goes to the top corners too and says nothing when it lands where it was", () => {
    const { frame, onCornerChange } = pip({ corner: "top-left" });
    fireEvent.pointerDown(frame, { button: 0, pointerId: 1, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(frame, { pointerId: 1, clientX: 30, clientY: 30 });
    fireEvent.pointerUp(frame, { pointerId: 1, clientX: 30, clientY: 30 });
    expect(onCornerChange).not.toHaveBeenCalled();
    fireEvent.pointerDown(frame, { button: 0, pointerId: 1, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(frame, { pointerId: 1, clientX: 600, clientY: 30 });
    fireEvent.pointerUp(frame, { pointerId: 1, clientX: 600, clientY: 30 });
    expect(onCornerChange).toHaveBeenCalledWith("top-right");
  });

  it("docks when let go past the right edge", () => {
    const { frame, onDock, onCornerChange } = pip();
    fireEvent.pointerDown(frame, { button: 0, pointerId: 1, clientX: 510, clientY: 420 });
    fireEvent.pointerMove(frame, { pointerId: 1, clientX: 2000, clientY: 420 });
    expect(at(frame)).toBe("translate(656px, 408px)");
    fireEvent.pointerUp(frame, { pointerId: 1, clientX: 795, clientY: 420 });
    expect(onDock).toHaveBeenCalledOnce();
    expect(onCornerChange).not.toHaveBeenCalled();
  });

  it("can't be dragged past its edge without a dock", () => {
    const { frame } = pip({ onDock: undefined });
    fireEvent.pointerDown(frame, { button: 0, pointerId: 1, clientX: 510, clientY: 420 });
    fireEvent.pointerMove(frame, { pointerId: 1, clientX: 2000, clientY: 420 });
    expect(at(frame)).toBe("translate(512px, 408px)");
  });

  it("ignores other buttons, presses on its actions and moves without a press", () => {
    const { frame, onOpen } = pip({
      actions: <button type="button">Close</button>,
      caption: "Searching",
      status: "Working",
      active: true,
    });
    expect(frame.textContent).toContain("Searching");
    expect(frame.textContent).toContain("Working");
    fireEvent.pointerMove(frame, { pointerId: 1, clientX: 520, clientY: 430 });
    fireEvent.pointerUp(frame, { pointerId: 1 });
    fireEvent.pointerDown(frame, { button: 2, pointerId: 1 });
    fireEvent.pointerUp(frame, { pointerId: 1 });
    fireEvent.pointerDown(screen.getByRole("button", { name: "Close" }), { button: 0, pointerId: 1 });
    fireEvent.pointerUp(frame, { pointerId: 1 });
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("drops a drag that is cancelled", () => {
    const { frame, onOpen, onCornerChange } = pip();
    fireEvent.pointerDown(frame, { button: 0, pointerId: 1, clientX: 510, clientY: 420 });
    fireEvent.pointerMove(frame, { pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerCancel(frame, { pointerId: 1 });
    expect(at(frame)).toBe("translate(500px, 408px)");
    fireEvent.pointerUp(frame, { pointerId: 1 });
    expect(onOpen).not.toHaveBeenCalled();
    expect(onCornerChange).not.toHaveBeenCalled();
  });

  it("stays hidden until it has a container to rest in", () => {
    render(
      <FloatingPip
        label="Loose"
        picture={<span />}
        corner="top-left"
        openLabel="Open"
        onCornerChange={vi.fn()}
        onOpen={vi.fn()}
      />,
    );
    const frame = screen.getByRole("group", { name: "Loose" });
    expect(frame.style.transform).toBe("");
  });
});
