import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { WorkspaceReviewNote } from "../src/navigation/workspaces/WorkspaceReviewNote";
afterEach(cleanup);

it("keeps preview text inert, waits for a note and requires a separate explicit save", async () => {
  const save = vi.fn();
  const include = vi.fn();
  const common = {
    path: "src/ui.ts",
    lines: "Line 18",
    note: "",
    include: false,
    excerpt: "line" as const,
    preview: "<a href='bad'>link</a>",
    busy: false,
    disabled: false,
    onSave: save,
    onInclude: include,
    onChange: vi.fn(),
    onClose: vi.fn(),
  };
  const view = render(<WorkspaceReviewNote {...common} />);
  const modal = within(await screen.findByRole("dialog"));
  expect(modal.queryByRole("link")).toBeNull();
  expect(modal.getByLabelText("Draft preview").hasAttribute("readonly")).toBe(
    true,
  );
  const action = modal.getByRole("button", { name: "Create private draft" });
  fireEvent.click(action);
  expect(save).not.toHaveBeenCalled();
  fireEvent.click(modal.getByLabelText("Include line text"));
  expect(include).toHaveBeenCalledWith(true);
  view.rerender(<WorkspaceReviewNote {...common} note="Help" />);
  fireEvent.keyDown(modal.getByLabelText("Review note"), { key: "Enter" });
  expect(save).not.toHaveBeenCalled();
  fireEvent.click(action);
  expect(save).toHaveBeenCalledOnce();
  view.rerender(<WorkspaceReviewNote {...common} note="Help" busy />);
  expect(action.hasAttribute("disabled")).toBe(true);
});
