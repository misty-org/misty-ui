import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Walkers } from "./Walkers";

const animate = vi.fn(() => ({ cancel: vi.fn(), startTime: 0 }));

afterEach(() => {
  cleanup();
  animate.mockClear();
  Reflect.deleteProperty(HTMLElement.prototype, "animate");
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const quiet = (matches: boolean) =>
  vi.stubGlobal("matchMedia", () => ({
    matches,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));

it("walks only in a visible window and stops on unmount", () => {
  vi.useFakeTimers();
  quiet(false);
  Object.assign(HTMLElement.prototype, { animate });
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(500);
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  const { container, unmount } = render(<Walkers ids={["engine:claude", "engine:codex"]} />);
  expect(container.querySelectorAll("[data-walker]")).toHaveLength(2);
  expect(animate).not.toHaveBeenCalled();
  hidden.mockReturnValue(false);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(animate).toHaveBeenCalledTimes(2);
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});

it("draws nobody with Reduce Motion on", () => {
  quiet(true);
  const { container } = render(<Walkers ids={["engine:claude"]} />);
  expect(container.querySelector("[data-walkers]")).toBeTruthy();
  expect(container.querySelector("[data-walker]")).toBeNull();
});
