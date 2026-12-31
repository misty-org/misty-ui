import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ToolbarWalkers } from "./ToolbarWalkers";

const animate = vi.fn(() => ({ cancel: vi.fn(), startTime: 0 }));

beforeEach(() => {
  vi.useFakeTimers();
  animate.mockClear();
  Object.assign(HTMLElement.prototype, { animate });
});

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(HTMLElement.prototype, "animate");
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const atWork = (id: string) => ({ id, label: id, state: "working" as const });

const barWidth = (width: number) =>
  vi
    .spyOn(HTMLElement.prototype, "getBoundingClientRect")
    .mockReturnValue(new DOMRect(0, 0, width, 40));

/** The bar's size is told once it is drawn, and looked at a moment later. */
const settled = () => act(() => void vi.advanceTimersByTime(200));

it("walks only in a visible window and stops on unmount", () => {
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  barWidth(500);
  const { unmount } = render(<ToolbarWalkers crew={[atWork("engine:claude")]} />);
  settled();
  expect(animate).not.toHaveBeenCalled();
  hidden.mockReturnValue(false);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(animate).toHaveBeenCalledTimes(1);
  // Moving focus into an attached browser window must not freeze the walkers.
  window.dispatchEvent(new Event("blur"));
  expect(vi.getTimerCount()).toBe(1);
  hidden.mockReturnValue(true);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(vi.getTimerCount()).toBe(0);
  unmount();
  hidden.mockReturnValue(false);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(animate).toHaveBeenCalledTimes(1);
});

it("plans each walk ahead instead of running code for every frame", () => {
  vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  barWidth(500);
  const frame = vi.spyOn(window, "requestAnimationFrame");
  render(<ToolbarWalkers crew={[atWork("engine:claude"), atWork("engine:codex")]} />);
  act(() => void vi.advanceTimersByTime(9_000));
  expect(animate).toHaveBeenCalledTimes(2);
  act(() => void vi.advanceTimersByTime(2_000));
  expect(animate).toHaveBeenCalledTimes(4);
  expect(frame).not.toHaveBeenCalled();
});

it("hides the crew in a bar too narrow to walk in", () => {
  vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  barWidth(60);
  const { container } = render(<ToolbarWalkers crew={[atWork("engine:claude")]} />);
  settled();
  expect(container.querySelector("[data-toolbar-walkers]")?.hasAttribute("data-hidden")).toBe(true);
  expect(animate).not.toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
});

it("lets everyone walk but those that wait for the person", () => {
  vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  barWidth(500);
  const { container } = render(
    <ToolbarWalkers
      crew={[
        { id: "bot:b2", label: "Bo: idle", state: "idle" },
        { id: "bot:b1:mascot:orb:8054f0:none:halo", label: "Ada: waiting", state: "needs_you" },
        atWork("bot:b3"),
      ]}
    />,
  );
  settled();
  expect(animate).toHaveBeenCalledTimes(2);
  expect(container.querySelectorAll("[data-standing]").length).toBe(1);
  expect(container.querySelector("[data-standing] [data-bot-sprite]")?.getAttribute("data-bot-sprite")).toBe(
    "mascot:orb:8054f0:none:halo",
  );
});
