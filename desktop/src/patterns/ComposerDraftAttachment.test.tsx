import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ComposerDraftAttachment } from "./ComposerDraftAttachment";

afterEach(cleanup);
const file = { name: "Notes.txt", details: "32.8 KB", onRemove: vi.fn() };
it("keeps preparation, failure and removal visible without a hover gesture", () => {
  const view = render(
    <ComposerDraftAttachment {...file} state="uploading" progress={0.4} />,
  );
  expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe(
    "40",
  );
  expect(
    screen.getByRole("status", { name: "Preparing Notes.txt" }),
  ).toBeTruthy();
  view.rerender(<ComposerDraftAttachment {...file} state="failed" />);
  expect(screen.getByRole("alert").textContent).toBe("Failed");
  fireEvent.click(screen.getByRole("button", { name: "Remove Notes.txt" }));
  expect(file.onRemove).toHaveBeenCalledOnce();
  view.rerender(<ComposerDraftAttachment {...file} state="ready" />);
  expect(screen.getByText("32.8 KB")).toBeTruthy();
  expect(screen.getByText("Notes.txt")).toBeTruthy();
});

it("previews an image and falls back to its name if the thumbnail is lost", async () => {
  const remove = vi.fn();
  render(
    <ComposerDraftAttachment
      name="Diagram.png"
      details="21.1 KB"
      preview="blob:preview"
      state="ready"
      onRemove={remove}
    />,
  );
  const trigger = screen.getByRole("button", { name: "Preview Diagram.png" });
  fireEvent.click(trigger);
  const dialog = await screen.findByRole("dialog", { name: "Diagram.png" });
  expect(dialog.querySelector("img")?.src).toBe("blob:preview");
  fireEvent.keyDown(dialog, { key: "Escape" });
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(remove).not.toHaveBeenCalled();
  fireEvent.error(screen.getByAltText("Diagram.png"));
  expect(
    screen.queryByRole("button", { name: "Preview Diagram.png" }),
  ).toBeNull();
  expect(screen.getByText("Diagram.png")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Remove Diagram.png" }));
  expect(remove).toHaveBeenCalledOnce();
});

it("shows a retry control only while the owner can recover a failed file", () => {
  const retry = vi.fn();
  const remove = vi.fn();
  const props = { ...file, onRetry: retry, onRemove: remove };
  const view = render(
    <ComposerDraftAttachment
      {...props}
      state="failed"
      error="No local storage"
    />,
  );
  expect(screen.getByRole("alert").textContent).toBe("No local storage");
  fireEvent.click(screen.getByRole("button", { name: "Retry Notes.txt" }));
  expect(retry).toHaveBeenCalledOnce();
  expect(remove).not.toHaveBeenCalled();
  view.rerender(<ComposerDraftAttachment {...props} state="uploading" />);
  expect(screen.queryByRole("button", { name: "Retry Notes.txt" })).toBeNull();
  expect(screen.getByRole("button", { name: "Remove Notes.txt" })).toBeTruthy();
});
