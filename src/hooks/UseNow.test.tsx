import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useNow, type ClockStep } from "./use_now";

function Clock({ step, name }: { step?: ClockStep; name: string }) {
  const now = useNow(step);
  return <p data-testid={name}>{new Date(now).toISOString()}</p>;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-30T12:00:30.000Z"));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const shown = (name: string) => screen.getByTestId(name).textContent;

describe("useNow", () => {
  it("moves on at each new minute", () => {
    render(<Clock name="m" />);
    expect(shown("m")).toBe("2026-11-30T12:00:30.000Z");
    act(() => {
      vi.advanceTimersByTime(29_000);
    });
    expect(shown("m")).toBe("2026-11-30T12:00:30.000Z");
    act(() => {
      vi.advanceTimersByTime(1_100);
    });
    expect(shown("m")).toBe("2026-11-30T12:01:00.020Z");
  });

  it("moves on every second and shares one clock between components", () => {
    render(
      <>
        <Clock step="second" name="a" />
        <Clock step="second" name="b" />
      </>,
    );
    act(() => {
      vi.advanceTimersByTime(1_050);
    });
    expect(shown("a")).toBe(shown("b"));
    expect(shown("a")).not.toBe("2026-11-30T12:00:30.000Z");
  });

  it("stops while hidden and catches up once seen again", () => {
    const visibility = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    render(<Clock step="second" name="h" />);
    act(() => {
      vi.advanceTimersByTime(1_100);
    });
    act(() => {
      vi.advanceTimersByTime(5_000);
    });
    const hiddenAt = shown("h");
    expect(hiddenAt).toBe("2026-11-30T12:00:30.000Z");
    visibility.mockReturnValue("visible");
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(shown("h")).not.toBe(hiddenAt);
    act(() => {
      window.dispatchEvent(new Event("focus"));
    });
    act(() => {
      vi.advanceTimersByTime(1_100);
    });
    expect(new Date(shown("h")!).getTime()).toBeGreaterThan(new Date("2026-11-30T12:00:36.000Z").getTime());
  });

  it("stops its timer once nobody watches", () => {
    const { unmount } = render(<Clock name="u" />);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
