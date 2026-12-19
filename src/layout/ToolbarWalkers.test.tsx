import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ToolbarWalkers } from "./ToolbarWalkers";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("only animates in a visible window and stops on unmount", () => {
  vi.useFakeTimers();
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 500, 40));
  const { container, unmount } = render(<ToolbarWalkers marks={["engine:claude"]} />);
  const layer = container.querySelector("[data-toolbar-walkers]")!;
  expect(vi.getTimerCount()).toBe(0);
  hidden.mockReturnValue(false);
  document.dispatchEvent(new Event("visibilitychange"));
  vi.advanceTimersByTime(100);
  expect(layer.hasAttribute("data-hidden")).toBe(false);
  expect(vi.getTimerCount()).toBe(1);
  // Moving focus into an attached browser window must not freeze the walkers.
  window.dispatchEvent(new Event("blur"));
  expect(layer.hasAttribute("data-hidden")).toBe(false);
  expect(vi.getTimerCount()).toBe(1);
  hidden.mockReturnValue(true);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(layer.hasAttribute("data-hidden")).toBe(true);
  expect(vi.getTimerCount()).toBe(0);
  unmount();
  hidden.mockReturnValue(false);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(vi.getTimerCount()).toBe(0);
});

it("backs off when the toolbar is narrow and cancels the retry when hidden", () => {
  vi.useFakeTimers();
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  const frame = vi.spyOn(window, "requestAnimationFrame");
  render(<ToolbarWalkers marks={["engine:claude"]} />);
  vi.advanceTimersByTime(500);
  expect(frame).toHaveBeenCalledTimes(1);
  hidden.mockReturnValue(true);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(vi.getTimerCount()).toBe(0);
});
