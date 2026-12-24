import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Walkers } from "./Walkers";

afterEach(() => {
  cleanup();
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
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  const { container, unmount } = render(<Walkers ids={["engine:claude", "bot:triage"]} />);
  expect(container.querySelectorAll("[data-walker]")).toHaveLength(2);
  expect(vi.getTimerCount()).toBe(0);
  hidden.mockReturnValue(false);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(vi.getTimerCount()).toBe(1);
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});

it("draws nobody with Reduce Motion on", () => {
  quiet(true);
  const { container } = render(<Walkers ids={["engine:claude"]} />);
  expect(container.querySelector("[data-walkers]")).toBeTruthy();
  expect(container.querySelector("[data-walker]")).toBeNull();
});
