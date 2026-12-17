import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ComposerFileReview } from "./ComposerFileReview";

afterEach(cleanup);
const review = () => ({
  title: "Review with Ada",
  description: "Separate session on this Mac",
  prompt: "Look at the totals",
  attachments: <span>Budget.csv</span>,
  canRun: true,
  onRun: vi.fn(),
  onStop: vi.fn(),
  onClose: vi.fn(),
  onClear: vi.fn(),
});
const button = (name: string) => screen.getByRole("button", { name });

it("requires explicit confirmation after the provider and draft are visible", async () => {
  const props = review();
  const view = render(<ComposerFileReview {...props} canRun={false} />);
  await waitFor(() =>
    expect(document.activeElement).toBe(button("Back to draft")),
  );
  expect(screen.getByText("Budget.csv")).toBeTruthy();
  expect(screen.getByText("Look at the totals")).toBeTruthy();
  fireEvent.click(button("Run on this Mac"));
  expect(props.onRun).not.toHaveBeenCalled();
  view.rerender(<ComposerFileReview {...props} />);
  expect(
    fireEvent.keyDown(button("Run on this Mac"), {
      key: "Enter",
      repeat: true,
    }),
  ).toBe(false);
  expect(props.onRun).not.toHaveBeenCalled();
  fireEvent.click(button("Run on this Mac"));
  expect(props.onRun).toHaveBeenCalledOnce();
});
it.each(["preparing", "running"] as const)(
  "keeps Stop reachable while %s",
  (phase) => {
    const props = review();
    const view = render(<ComposerFileReview {...props} phase={phase} />);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(props.onClose).not.toHaveBeenCalled();
    fireEvent.click(button("Stop"));
    view.rerender(<ComposerFileReview {...props} phase={phase} stopping />);
    fireEvent.click(button("Stop"));
    expect(props.onStop).toHaveBeenCalledOnce();
    expect(screen.queryByRole("button", { name: "Clear draft" })).toBeNull();
  },
);
it("offers copy and explicit clearing only after success", () => {
  const props = review();
  const view = render(
    <ComposerFileReview {...props} phase="failed" error="Reattach the file" />,
  );
  expect(screen.getByRole("alert").textContent).toBe("Reattach the file");
  expect(screen.queryByRole("button", { name: "Clear draft" })).toBeNull();
  fireEvent.click(button("Back to draft"));
  expect(props.onClose).toHaveBeenCalledOnce();
  expect(props.onClear).not.toHaveBeenCalled();
  view.rerender(
    <ComposerFileReview {...props} phase="completed" answer="Local result" />,
  );
  expect(button("Copy result")).toBeTruthy();
  expect(button("Keep draft")).toBeTruthy();
  fireEvent.click(button("Clear draft"));
  expect(props.onClear).toHaveBeenCalledOnce();
});
