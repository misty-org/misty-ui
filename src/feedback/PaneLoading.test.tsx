import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PaneLoading } from "./PaneLoading";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("PaneLoading", () => {
  it("is one busy status named for screen readers", () => {
    render(<PaneLoading label="Loading messages" />);
    const status = screen.getByRole("status", { name: "Loading messages" });
    expect(status.getAttribute("aria-busy")).toBe("true");
    expect(status.textContent).toBe("");
  });

  it("never stalls without a retry", () => {
    render(<PaneLoading label="Loading messages" />);
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(screen.getByRole("status", { name: "Loading messages" })).toBeTruthy();
  });

  it("says it is taking a while after 20 seconds and offers Try again", () => {
    const onRetry = vi.fn();
    render(<PaneLoading label="Starting the terminal" what="the terminal" onRetry={onRetry} />);
    act(() => {
      vi.advanceTimersByTime(19_999);
    });
    expect(screen.queryByText("The terminal is taking a while")).toBeNull();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.getByText("The terminal is taking a while")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("stalls after a custom wait without a retry", () => {
    render(<PaneLoading label="Loading the preview" stallAfterMs={500} />);
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(screen.getByText("It is taking a while")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("does not stall when stallAfterMs is false", () => {
    render(<PaneLoading label="Downloading" onRetry={vi.fn()} stallAfterMs={false} />);
    act(() => {
      vi.advanceTimersByTime(120_000);
    });
    expect(screen.getByRole("status", { name: "Downloading" })).toBeTruthy();
  });

  it("starts the wait over when the label changes", () => {
    const { rerender } = render(<PaneLoading label="One" stallAfterMs={1000} />);
    act(() => {
      vi.advanceTimersByTime(800);
    });
    rerender(<PaneLoading label="Two" stallAfterMs={1000} />);
    act(() => {
      vi.advanceTimersByTime(800);
    });
    expect(screen.getByRole("status", { name: "Two" })).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(screen.getByText("It is taking a while")).toBeTruthy();
  });

  it("shows the failure with its message and Try again", () => {
    const onRetry = vi.fn();
    render(<PaneLoading label="Starting" what="CyberChef" error={new Error("Port in use")} onRetry={onRetry} />);
    expect(screen.getByText("CyberChef couldn't start")).toBeTruthy();
    expect(screen.getByText("Port in use")).toBeTruthy();
    expect(screen.queryByRole("status", { name: "Starting" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalled();
  });

  it("shows a failure given as text", () => {
    render(<PaneLoading label="Starting" error="Nope" inline />);
    expect(screen.getByText("It couldn't start")).toBeTruthy();
    expect(screen.getByText("Nope")).toBeTruthy();
  });

  describe("as a row", () => {
    it("is a busy status at first", () => {
      render(<PaneLoading row label="Checking Claude Code" />);
      expect(screen.getByRole("status", { name: "Checking Claude Code" }).getAttribute("aria-busy")).toBe("true");
    });

    it("turns into an alert with its error and retry", () => {
      const onRetry = vi.fn();
      render(<PaneLoading row label="Checking" error="Not found" onRetry={onRetry} />);
      expect(screen.getByRole("alert").textContent).toContain("Not found");
      fireEvent.click(screen.getByRole("button", { name: "Try again" }));
      expect(onRetry).toHaveBeenCalled();
    });

    it("says the check is taking a while once stalled", () => {
      render(<PaneLoading row label="Checking" what="the check" onRetry={vi.fn()} />);
      act(() => {
        vi.advanceTimersByTime(20_000);
      });
      const status = screen.getByRole("status");
      expect(status.getAttribute("aria-busy")).toBeNull();
      expect(status.textContent).toContain("The check is taking a while");
    });

    it("stalls without a retry button when there is none", () => {
      render(<PaneLoading row label="Checking" stallAfterMs={10} />);
      act(() => {
        vi.advanceTimersByTime(10);
      });
      expect(screen.queryByRole("button")).toBeNull();
      expect(screen.getByRole("status").textContent).toContain("It is taking a while");
    });
  });
});
