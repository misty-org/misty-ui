// T3 Code ThreadWorkspaceDialog.tsx, 3230a8a3. MIT © 2026 T3 Tools Inc.
import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  ThreadWorkspaceDialog,
  type ThreadWorkspaceReview,
} from "../src/patterns/ThreadWorkspaceDialog";

afterEach(cleanup);
const button = (name: string) => screen.getByRole("button", { name });
const pick = async (name: RegExp) =>
  fireEvent.click(await screen.findByRole("radio", { name }));
function setup() {
  const review = {
    current: "/repo/first",
    scratch: { label: "Thread folder" },
    projects: [
      { label: "Łódź", folder: "/repo/second" },
      { label: "Málaga", folder: "/repo/third" },
    ],
    choose: vi.fn(),
    move: vi.fn(),
  } satisfies ThreadWorkspaceReview;
  const props = {
    read: vi.fn(async (_signal: AbortSignal) => review),
    onMoved: vi.fn(),
    onClose: vi.fn(),
  };
  const view = render(<ThreadWorkspaceDialog {...props} />);
  return { review, view, ...props };
}
it("folds Latin accents, searches full paths and clears a selection when the filter changes", async () => {
  const { review, onMoved } = setup();
  const search = await screen.findByRole("searchbox", {
    name: "Search projects",
  });
  await screen.findByText(/Current folder.*first/);
  expect(button("Move thread")).toHaveProperty("disabled", true);
  await pick(/Thread folder/);
  expect(button("Move thread")).toHaveProperty("disabled", false);
  fireEvent.change(search, { target: { value: " lodz " } });
  expect(screen.getAllByRole("radio")).toHaveLength(1);
  expect(button("Move thread")).toHaveProperty("disabled", true);
  await pick(/Łódź/);
  fireEvent.change(search, { target: { value: "repo/third" } });
  expect(button("Move thread")).toHaveProperty("disabled", true);
  await pick(/Málaga/);
  expect(screen.getByRole("status").textContent).toContain("/repo/third");
  fireEvent.click(button("Clear selection"));
  expect(button("Move thread")).toHaveProperty("disabled", true);
  await pick(/Málaga/);
  expect(review.move).not.toHaveBeenCalled();
  fireEvent.click(button("Move thread"));
  await waitFor(() => expect(onMoved).toHaveBeenCalledTimes(1));
  expect(review.move.mock.calls[0][0]).toBe(review.projects[1]);
});
it("clears search on plain Escape and leaves a composing search alone", async () => {
  const { onClose } = setup();
  await screen.findByText(/Łódź/);
  const search = screen.getByRole("searchbox");
  fireEvent.change(search, { target: { value: "malaga" } });
  fireEvent.keyDown(search, { key: "Escape", isComposing: true, keyCode: 229 });
  expect(search).toHaveProperty("value", "malaga");
  fireEvent.keyDown(search, { key: "Escape" });
  expect(search).toHaveProperty("value", "");
  expect(onClose).not.toHaveBeenCalled();
});
it("reviews the full chosen directory and locks submission until a single move completes", async () => {
  const { review, onMoved } = setup();
  const directory = {
    label: "Linked folder",
    folder: "/repo/linked/with spaces",
  };
  review.choose.mockResolvedValue(directory);
  await screen.findByText(/Łódź/);
  fireEvent.click(button("Choose linked folder"));
  expect((await screen.findByText(/Next local session/)).textContent).toContain(
    directory.folder,
  );
  expect(review.move).not.toHaveBeenCalled();
  let finish!: () => void;
  review.move.mockReturnValue(
    new Promise<void>((resolve) => {
      finish = resolve;
    }),
  );
  const submit = button("Move thread");
  fireEvent.click(submit);
  fireEvent.click(submit);
  expect(button("Cancel")).toHaveProperty("disabled", true);
  expect(review.move).toHaveBeenCalledTimes(1);
  expect(review.move.mock.calls[0][0]).toBe(directory);
  finish();
  await waitFor(() => expect(onMoved).toHaveBeenCalledTimes(1));
});
it("discards failed confirmations, never replaying a move or exposing native errors", async () => {
  const { review, onMoved } = setup();
  review.move.mockRejectedValue(Error("private details"));
  await pick(/Thread folder/);
  fireEvent.click(button("Move thread"));
  const warning = await screen.findByRole("alert");
  expect(warning.textContent).toMatch(/Reopen/);
  expect(warning.textContent).not.toContain("private details");
  expect(button("Move thread")).toHaveProperty("disabled", true);
  expect(screen.queryByRole("radio")).toBeNull();
  expect(onMoved).not.toHaveBeenCalled();
});
it("aborts the original request when dismissed and never closes a newer request", async () => {
  const { view, read, onMoved, review } = setup();
  await pick(/Thread folder/);
  let finish!: () => void;
  review.move.mockReturnValue(
    new Promise<void>((resolve) => {
      finish = resolve;
    }),
  );
  fireEvent.click(button("Move thread"));
  view.unmount();
  expect(read.mock.calls[0][0].aborted).toBe(true);
  finish();
  await Promise.resolve();
  expect(onMoved).not.toHaveBeenCalled();
});
