import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { BrowserFind } from "../desktop/src/patterns/BrowserFind";

const input = () => screen.getByLabelText<HTMLInputElement>("Find in page");
const query = (value: string) =>
  fireEvent.change(input(), { target: { value } });
const press = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("debounces input, steps with Enter or Shift+Enter, reselects the query and cleans up on close", async () => {
  vi.useFakeTimers();
  const onFind = vi.fn().mockResolvedValue(true);
  const onClose = vi.fn();
  const props = { onFind, onClose };
  const pane = render(<BrowserFind focusRequest={1} {...props} />);
  expect(document.activeElement).toBe(input());
  query("wor");
  query("word");
  await act(() => vi.advanceTimersByTimeAsync(180));
  expect(onFind).toHaveBeenCalledExactlyOnceWith("start", "word");
  expect(screen.getByRole("status").textContent).toBe("Match found");
  await act(async () => {
    fireEvent.keyDown(input(), { key: "Enter" });
    fireEvent.keyDown(input(), { key: "Enter", shiftKey: true });
    press("Next match");
    press("Previous match");
  });
  expect(onFind.mock.calls.map(([operation]) => operation)).toEqual([
    "start",
    "next",
    "previous",
    "next",
    "previous",
  ]);
  pane.rerender(<BrowserFind focusRequest={2} {...props} />);
  expect(input().selectionStart).toBe(0);
  expect(input().selectionEnd).toBe(4);
  fireEvent.keyDown(input(), { key: "Escape" });
  expect(onClose).toHaveBeenCalledOnce();
  pane.unmount();
  expect(onFind).toHaveBeenLastCalledWith("stop", "");
});

it("does not display stale replies or distinguish rejected targets, and clears without persisting", async () => {
  let finish!: (result: boolean) => void;
  const onFind = vi
    .fn()
    .mockImplementationOnce(
      () =>
        new Promise<boolean>((resolve) => {
          finish = resolve;
        }),
    )
    .mockResolvedValueOnce(false)
    .mockResolvedValueOnce(null)
    .mockRejectedValueOnce(new Error("private context"));
  render(<BrowserFind focusRequest={1} onFind={onFind} onClose={vi.fn()} />);
  query("old");
  fireEvent.keyDown(input(), { key: "Enter" });
  query("new");
  fireEvent.keyDown(input(), { key: "Enter" });
  expect((await screen.findByRole("status")).textContent).toBe("No matches");
  await act(async () => finish(true));
  expect(screen.getByRole("status").textContent).toBe("No matches");
  press("Clear search");
  expect(onFind).toHaveBeenLastCalledWith("stop", "");
  expect(screen.queryByRole("status")).toBeNull();
  query("later");
  fireEvent.keyDown(input(), { key: "Enter" });
  await screen.findByText("Find unavailable");
  expect(screen.queryByText("private context")).toBeNull();
});

it("suppresses partial IME composition and overlarge UTF-8 queries", async () => {
  vi.useFakeTimers();
  const onFind = vi.fn().mockResolvedValue(null);
  const onClose = vi.fn();
  render(<BrowserFind focusRequest={1} onFind={onFind} onClose={onClose} />);
  fireEvent.compositionStart(input());
  query("編");
  fireEvent.keyDown(input(), { key: "Enter" });
  fireEvent.keyDown(input(), { key: "Escape" });
  await act(() => vi.advanceTimersByTimeAsync(500));
  expect(onFind).not.toHaveBeenCalled();
  expect(onClose).not.toHaveBeenCalled();
  fireEvent.compositionEnd(input());
  query("編".repeat(750));
  expect(screen.getByRole("status").textContent).toBe("Query too long");
  fireEvent.keyDown(input(), { key: "Enter" });
  await act(() => vi.advanceTimersByTimeAsync(500));
  expect(onFind).not.toHaveBeenCalled();
  query("編集中");
  await act(() => vi.advanceTimersByTimeAsync(500));
  expect(onFind).toHaveBeenCalledExactlyOnceWith("start", "編集中");
});
