import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AgentWorkCover, type AgentAtWork } from "./AgentWorkCover";

afterEach(cleanup);

const scout: AgentAtWork = { id: "s", name: "Scout", face: <span>S</span>, tone: "blue", doing: "Adding the kick" };
const rae: AgentAtWork = { id: "r", name: "Rae", face: <span>R</span>, tone: "green" };
const ivy: AgentAtWork = { id: "i", name: "Ivy", face: <span>I</span>, tone: "pink" };

function cover(props: Partial<Parameters<typeof AgentWorkCover>[0]> = {}) {
  const handlers = { onTakeOver: vi.fn(), onStop: vi.fn(), onSpeedUp: vi.fn() };
  const view = render(<AgentWorkCover agents={[scout]} fast={false} {...handlers} {...props} />);
  return { ...handlers, view };
}

describe("AgentWorkCover", () => {
  it("draws nothing while no agent works", () => {
    const { view } = cover({ agents: [] });
    expect(view.container.innerHTML).toBe("");
  });

  it("says what one agent is doing", () => {
    cover();
    expect(screen.getByText("Scout: adding the kick")).toBeTruthy();
  });

  it("names an agent with nothing to say as working", () => {
    cover({ agents: [rae] });
    expect(screen.getByText("Rae is working")).toBeTruthy();
  });

  it("names several agents together", () => {
    cover({ agents: [scout, rae, ivy] });
    expect(screen.getByText("Scout, Rae and Ivy are working")).toBeTruthy();
  });

  it("offers Speed up, Take over and Stop", () => {
    const { onSpeedUp, onTakeOver, onStop } = cover({ fast: true });
    const speed = screen.getByRole("button", { name: "Speed up" });
    expect(speed.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(speed);
    fireEvent.click(screen.getByRole("button", { name: "Take over" }));
    fireEvent.click(screen.getByRole("button", { name: "Stop" }));
    expect(onSpeedUp).toHaveBeenCalled();
    expect(onTakeOver).toHaveBeenCalled();
    expect(onStop).toHaveBeenCalled();
  });

  it("passes a selection through as spots on the page", () => {
    const onSelect = vi.fn();
    const { view } = cover({ onSelect });
    const surface = view.container.querySelector<HTMLElement>("[data-slot=agent-work-cover]")!;
    surface.setPointerCapture = vi.fn();
    vi.spyOn(surface, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 200, 100));
    fireEvent.pointerDown(surface, { button: 2, clientX: 50, clientY: 50 });
    expect(onSelect).not.toHaveBeenCalled();
    fireEvent.pointerDown(surface, { button: 0, clientX: 50, clientY: 50, pointerId: 1 });
    expect(onSelect).toHaveBeenLastCalledWith({ x: 0.25, y: 0.5 }, { x: 0.25, y: 0.5 });
    fireEvent.pointerMove(surface, { clientX: 400, clientY: -10 });
    expect(onSelect).toHaveBeenLastCalledWith({ x: 0.25, y: 0.5 }, { x: 1, y: 0 });
    fireEvent.pointerUp(surface);
    fireEvent.pointerMove(surface, { clientX: 10, clientY: 10 });
    expect(onSelect).toHaveBeenCalledTimes(2);
  });

  it("copies with ⌘C only once something was selected", () => {
    const onCopy = vi.fn();
    const { view } = cover({ onCopy, onSelect: vi.fn() });
    const surface = view.container.querySelector<HTMLElement>("[data-slot=agent-work-cover]")!;
    surface.setPointerCapture = vi.fn();
    fireEvent.keyDown(window, { key: "c", metaKey: true });
    expect(onCopy).not.toHaveBeenCalled();
    fireEvent.pointerDown(surface, { button: 0, clientX: 0, clientY: 0, pointerId: 1 });
    fireEvent.pointerMove(surface, { clientX: 5, clientY: 5 });
    fireEvent.keyDown(window, { key: "x", metaKey: true });
    fireEvent.keyDown(window, { key: "C", ctrlKey: true });
    expect(onCopy).toHaveBeenCalledTimes(1);
  });

  it("gathers wheel scrolling into one scroll a frame", () => {
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      frames.push(callback);
      return frames.length;
    });
    const onScroll = vi.fn();
    const { view } = cover({ onScroll });
    const surface = view.container.querySelector<HTMLElement>("[data-slot=agent-work-cover]")!;
    fireEvent.wheel(surface, { deltaX: 3, deltaY: 10 });
    fireEvent.wheel(surface, { deltaX: 1, deltaY: 20 });
    expect(frames).toHaveLength(1);
    act(() => frames[0]!(0));
    expect(onScroll).toHaveBeenCalledExactlyOnceWith(4, 30);
  });

  it("ignores the wheel without onScroll and keeps the page's own menu away", () => {
    const { view } = cover();
    const surface = view.container.querySelector<HTMLElement>("[data-slot=agent-work-cover]")!;
    fireEvent.wheel(surface, { deltaY: 10 });
    const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
    surface.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });
});
