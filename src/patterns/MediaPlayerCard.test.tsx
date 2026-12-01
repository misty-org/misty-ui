import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MediaPlayerCard, type MediaPlayerCardProps } from "./MediaPlayerCard";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-30T12:00:00Z"));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function player(props: Partial<MediaPlayerCardProps> = {}) {
  const handlers = {
    onPlay: vi.fn(),
    onPause: vi.fn(),
    onPrevious: vi.fn(),
    onNext: vi.fn(),
    onSeek: vi.fn(),
    onToggleMute: vi.fn(),
  };
  const view = render(<MediaPlayerCard title="Song" detail="Artist" playing={false} position={65} length={200} {...handlers} {...props} />);
  return { ...handlers, view };
}

const slider = () => screen.getByRole("slider", { name: "Playback position" });

describe("MediaPlayerCard", () => {
  it("plays and pauses the track", () => {
    const { onPlay, onPause, view } = player();
    fireEvent.click(screen.getByRole("button", { name: "Play Song" }));
    expect(onPlay).toHaveBeenCalled();
    view.rerender(<MediaPlayerCard title="Song" playing position={65} length={200} onPlay={onPlay} onPause={onPause} />);
    fireEvent.click(screen.getByRole("button", { name: "Pause Song" }));
    expect(onPause).toHaveBeenCalled();
  });

  it("shows where it is and how long it runs", () => {
    player({ position: 3725, length: 7200 });
    expect(slider().getAttribute("aria-valuetext")).toBe("1:02:05 of 2:00:00");
  });

  it("moves the position on while playing, up to the track's end", () => {
    player({ playing: true, position: 190, length: 200 });
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(slider().getAttribute("aria-valuenow")).toBe("194");
    act(() => {
      vi.advanceTimersByTime(20_000);
    });
    expect(slider().getAttribute("aria-valuenow")).toBe("200");
  });

  it("steps through the track with the keys", () => {
    const { onSeek } = player();
    fireEvent.keyDown(slider(), { key: "ArrowRight" });
    expect(onSeek).toHaveBeenLastCalledWith(70);
    fireEvent.keyDown(slider(), { key: "ArrowLeft", shiftKey: true });
    expect(onSeek).toHaveBeenLastCalledWith(40);
    fireEvent.keyDown(slider(), { key: "End" });
    expect(onSeek).toHaveBeenLastCalledWith(200);
    fireEvent.keyDown(slider(), { key: "Home" });
    expect(onSeek).toHaveBeenLastCalledWith(0);
    fireEvent.keyDown(slider(), { key: "ArrowLeft" });
    expect(onSeek).toHaveBeenLastCalledWith(0);
    onSeek.mockClear();
    fireEvent.keyDown(slider(), { key: "a" });
    expect(onSeek).not.toHaveBeenCalled();
  });

  it("seeks where the bar is let go after dragging", () => {
    const { onSeek } = player();
    const bar = slider();
    bar.setPointerCapture = vi.fn();
    vi.spyOn(bar, "getBoundingClientRect").mockReturnValue(new DOMRect(100, 0, 200, 4));
    fireEvent.pointerDown(bar, { button: 0, clientX: 150, pointerId: 1 });
    expect(bar.getAttribute("aria-valuenow")).toBe("50");
    fireEvent.pointerMove(bar, { clientX: 500 });
    expect(bar.getAttribute("aria-valuenow")).toBe("200");
    fireEvent.pointerUp(bar, { clientX: 200 });
    expect(onSeek).toHaveBeenCalledWith(100);
    expect(bar.getAttribute("aria-valuenow")).toBe("100");
  });

  it("drops a scrub that is cancelled", () => {
    const { onSeek } = player();
    const bar = slider();
    bar.setPointerCapture = vi.fn();
    vi.spyOn(bar, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 200, 4));
    fireEvent.pointerDown(bar, { button: 0, clientX: 20, pointerId: 1 });
    fireEvent.pointerCancel(bar);
    fireEvent.pointerUp(bar, { clientX: 20 });
    expect(onSeek).not.toHaveBeenCalled();
    expect(bar.getAttribute("aria-valuenow")).toBe("65");
  });

  it("can't be seeked without onSeek", () => {
    const onPlay = vi.fn();
    render(<MediaPlayerCard title="Live" playing={false} position={10} length={100} onPlay={onPlay} onPause={vi.fn()} />);
    const bar = slider();
    expect(bar.tabIndex).toBe(-1);
    fireEvent.keyDown(bar, { key: "End" });
    fireEvent.pointerDown(bar, { button: 0, clientX: 10 });
    expect(bar.getAttribute("aria-valuenow")).toBe("10");
    expect((screen.getByRole("button", { name: "Previous" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("restarts the track when there is nothing before it", () => {
    const { onSeek, onPrevious } = player();
    fireEvent.click(screen.getByRole("button", { name: "Restart" }));
    expect(onSeek).toHaveBeenCalledWith(0);
    expect(onPrevious).not.toHaveBeenCalled();
  });

  it("goes to the previous and next tracks", () => {
    const { onPrevious, onNext } = player({ canPrevious: true, canNext: true });
    fireEvent.click(screen.getByRole("button", { name: "Previous" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(onPrevious).toHaveBeenCalled();
    expect(onNext).toHaveBeenCalled();
  });

  it("mutes and unmutes", () => {
    const { onToggleMute, view } = player();
    fireEvent.click(screen.getByRole("button", { name: "Mute" }));
    expect(onToggleMute).toHaveBeenCalled();
    view.rerender(<MediaPlayerCard title="Song" playing={false} muted onPlay={vi.fn()} onPause={vi.fn()} onToggleMute={onToggleMute} />);
    expect(screen.getByRole("button", { name: "Unmute" })).toBeTruthy();
  });

  it("shows no bar for a stream without a length", () => {
    render(
      <MediaPlayerCard title="Radio" artwork="cover.png" playing position={5} length={null} compact onPlay={vi.fn()} onPause={vi.fn()} actions={<span>Pop out</span>} />,
    );
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.getByText("Pop out")).toBeTruthy();
  });
});
