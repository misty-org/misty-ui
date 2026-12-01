import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NoticeViewport, notify, resetNotices, useNotice } from "./Notices";

afterEach(() => {
  cleanup();
  act(() => resetNotices());
  vi.useRealTimers();
});

const shown = () =>
  Array.from(document.querySelectorAll("[data-slot='notice']")).map((notice) => notice.textContent);

function Held({ show, message, onSelect, onDismiss }: { show: boolean; message: string; onSelect?: () => void; onDismiss?: () => void }) {
  useNotice(show, { message, tone: "error", action: onSelect ? { label: "Sign in", onSelect } : undefined, onDismiss });
  return null;
}

describe("notices", () => {
  it("mounts a viewport of its own when the app has none", async () => {
    await act(async () => {
      notify({ message: "First" });
      await Promise.resolve();
    });
    expect(document.querySelector("[data-slot='notice-fallback-host']")).toBeTruthy();
    await act(async () => {
      notify({ message: "Saved nowhere" });
      await Promise.resolve();
    });
    await waitFor(() => expect(screen.getByText("Saved nowhere")).toBeTruthy());
  });

  it("drops its own viewport when the app mounts one in time", async () => {
    act(() => void notify({ message: "Early" }));
    render(<NoticeViewport />);
    await act(async () => {
      await Promise.resolve();
    });
    expect(document.querySelector("[data-slot='notice-fallback-host']")).toBeNull();
    act(() => void notify({ message: "Later" }));
    expect(shown()).toEqual(["Early", "Later"]);
  });

  it("closes with its ×, telling the caller", () => {
    const onDismiss = vi.fn();
    render(<NoticeViewport />);
    act(() => void notify({ message: "Copied", onDismiss }));
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(onDismiss).toHaveBeenCalledOnce();
    expect(shown()).toEqual([]);
  });

  it("pauses while focus is inside and resumes when it leaves", () => {
    vi.useFakeTimers();
    render(<NoticeViewport />);
    act(() => void notify({ message: "Focus me" }));
    const viewport = document.querySelector<HTMLElement>("[data-slot='notice-viewport']")!;
    fireEvent.focus(screen.getByRole("button", { name: "Dismiss" }));
    act(() => vi.advanceTimersByTime(30_000));
    expect(shown()).toEqual(["Focus me"]);
    fireEvent.blur(viewport, { relatedTarget: screen.getByRole("button", { name: "Dismiss" }) });
    act(() => vi.advanceTimersByTime(30_000));
    expect(shown()).toEqual(["Focus me"]);
    fireEvent.blur(viewport, { relatedTarget: null });
    act(() => vi.advanceTimersByTime(30_000));
    expect(shown()).toEqual([]);
  });

  it("keeps held notices when more come than fit, the oldest waiting its turn", () => {
    vi.useFakeTimers();
    render(
      <>
        <NoticeViewport />
        <Held show message="One held" />
        <Held show message="Two held" />
        <Held show message="Three held" />
      </>,
    );
    act(() => void notify({ message: "Timed" }));
    expect(shown()).toEqual(["Two held", "Three held", "Timed"]);
    act(() => vi.advanceTimersByTime(10_000));
    expect(shown()).toEqual(["One held", "Two held", "Three held"]);
  });

  it("runs a held notice's action, and once dismissed stays away until shown afresh", () => {
    const onSelect = vi.fn();
    const onDismiss = vi.fn();
    const view = render(
      <>
        <NoticeViewport />
        <Held show message="Sign in to continue" onSelect={onSelect} onDismiss={onDismiss} />
      </>,
    );
    expect(screen.getByRole("alert").textContent).toContain("Sign in to continue");
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(onSelect).toHaveBeenCalled();
    expect(onDismiss).toHaveBeenCalled();
    expect(shown()).toEqual([]);
    view.rerender(
      <>
        <NoticeViewport />
        <Held show message="Sign in to continue" />
      </>,
    );
    expect(shown()).toEqual([]);
    view.rerender(
      <>
        <NoticeViewport />
        <Held show message="Sign in again" />
      </>,
    );
    expect(shown()).toHaveLength(1);
    expect(shown()[0]).toContain("Sign in again");
  });
});
