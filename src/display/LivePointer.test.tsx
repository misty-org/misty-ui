import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LivePointer } from "./LivePointer";

let frames: FrameRequestCallback[] = [];
let now = 1000;

beforeEach(() => {
  frames = [];
  now = 1000;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
    frames.push(callback);
    return frames.length;
  });
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const box = (container: HTMLElement) => container.firstElementChild as HTMLElement;

function runFrames(until: number) {
  while (frames.length) {
    const next = frames.shift()!;
    act(() => next(until));
  }
}

describe("LivePointer", () => {
  it("starts where it is placed, with its name and what it is doing", () => {
    const { container } = render(<LivePointer name="Ana" tone="blue" left={10} top={20} doing="Insert › Picture" face={<span>A</span>} />);
    expect(box(container).style.transform).toBe("translate(10px, 20px)");
    expect(container.textContent).toContain("Ana");
    expect(container.textContent).toContain("Insert › Picture");
    expect(box(container).getAttribute("aria-hidden")).toBe("true");
  });

  it("travels to a new spot over several frames and arrives there", () => {
    const { container, rerender } = render(<LivePointer name="Scout" tone="green" left={0} top={0} />);
    now = 2000;
    rerender(<LivePointer name="Scout" tone="green" left={400} top={300} />);
    expect(frames).toHaveLength(1);
    act(() => frames.shift()!(2050));
    const midway = box(container).style.transform;
    expect(midway).not.toBe("translate(400px, 300px)");
    runFrames(10_000);
    expect(box(container).style.transform).toBe("translate(400px, 300px)");
  });

  it("follows quick small steps straight", () => {
    const { container, rerender } = render(<LivePointer name="Ana" tone="pink" left={0} top={0} />);
    now = 1010;
    rerender(<LivePointer name="Ana" tone="pink" left={20} top={0} />);
    act(() => frames.shift()!(1010 + 37.5));
    expect(box(container).style.transform).toBe("translate(10px, 0px)");
    runFrames(5000);
    expect(box(container).style.transform).toBe("translate(20px, 0px)");
  });

  it("jumps when the move is under a pixel", () => {
    const { container, rerender } = render(<LivePointer name="Ana" tone="amber" left={0} top={0} />);
    now = 3000;
    rerender(<LivePointer name="Ana" tone="amber" left={0.5} top={0} />);
    expect(frames).toHaveLength(0);
    expect(box(container).style.transform).toBe("translate(0.5px, 0px)");
  });
});
