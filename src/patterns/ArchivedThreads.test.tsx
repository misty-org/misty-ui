import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ArchivedThreads } from "./ArchivedThreads";

afterEach(cleanup);
const entries = Array.from({ length: 55 }, (_, index) => ({
  key: String(index),
  group: "Tests",
  title: "Thread " + index,
  archivedAt: new Date(500000 - index * 100).toISOString(),
  pending: false,
  restore: vi.fn(),
}));
it("searches unmounted rows, preserves IME input and consumes Escape once", () => {
  const key = vi.fn();
  render(
    <div onKeyDown={key}>
      <ArchivedThreads
        entries={entries}
        scopeLabel="Studio"
        loading={false}
        onRefresh={vi.fn()}
      />
    </div>,
  );
  expect(screen.queryByText("Thread 54")).toBeNull();
  const search = screen.getByRole("searchbox") as HTMLInputElement;
  fireEvent.change(search, { target: { value: "Thread 54" } });
  expect(screen.getByText("Thread 54")).toBeTruthy();
  fireEvent.keyDown(search, { key: "Escape", isComposing: true });
  expect(search.value).toBe("Thread 54");
  fireEvent.keyDown(search, { key: "Escape" });
  expect(search.value).toBe("");
  expect(document.activeElement).toBe(search);
  expect(key).not.toHaveBeenCalled();
  fireEvent.keyDown(search, { key: "Escape" });
  expect(key).toHaveBeenCalledOnce();
  fireEvent.click(
    screen.getByRole("button", { name: "Show more archived threads" }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Restore Thread 54" }));
  expect(entries[54]!.restore).toHaveBeenCalledOnce();
});
