import { afterEach, expect, it, vi } from "vitest";
import { playOnBeat } from "./face_beat";

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const animation = () =>
  ({ currentTime: null, pause: vi.fn(), cancel: vi.fn() }) as unknown as Animation;

it("moves every face at the same moments with one timer, and none in a hidden window", () => {
  vi.useFakeTimers();
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  const [first, second] = [animation(), animation()];
  const stops = [playOnBeat([first], 0), playOnBeat([second], 500)];
  expect(vi.getTimerCount()).toBe(1);
  const before = Number(first.currentTime);
  vi.advanceTimersByTime(800);
  expect(Number(first.currentTime) - before).toBe(800);
  expect(Number(second.currentTime) - Number(first.currentTime)).toBe(500);
  hidden.mockReturnValue(true);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(vi.getTimerCount()).toBe(0);
  hidden.mockReturnValue(false);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(vi.getTimerCount()).toBe(1);
  for (const stop of stops) stop();
  expect(vi.getTimerCount()).toBe(0);
  expect(first.cancel).toHaveBeenCalled();
});
