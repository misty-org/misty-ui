import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { GitConflictDialog, type GitConflictFile } from "./GitConflictDialog";
import {
  editedText,
  getConflictResolutions,
  resolveBlock,
} from "@misty-ui/shared/patterns/review/conflictResolution";
import { findGitConflictBlocks } from "@misty-ui/shared/patterns/review/conflictBlocks";

afterEach(cleanup);
const initial = [
  "header",
  "<<<<<<< HEAD",
  "ours",
  "||||||| base",
  "ancestor",
  "=======",
  "other",
  ">>>>>>> topic",
  "end",
].join("\r\n");
const file: GitConflictFile = {
  kind: "both_modified",
  text: initial,
  revision: "orig",
};
function setup(current = file) {
  const onChange = vi.fn(),
    onClose = vi.fn(),
    onDirty = vi.fn();
  render(
    <GitConflictDialog
      file={current}
      path="features/file"
      onChange={onChange}
      onClose={onClose}
      onDirty={onDirty}
      pending={false}
      onRetry={vi.fn()}
    />,
  );
  return { onChange, onClose, onDirty };
}
const button = (name: string) => screen.getByRole("button", { name });
const click = (name: string) => fireEvent.click(button(name));

it.each([
  ["current", "ours"],
  ["incoming", "other"],
  ["both", "ours\r\nother"],
])(
  "applies %s only to the working draft with CRLF, then requests a separate save",
  (choice, expected) => {
    const { onChange, onDirty } = setup();
    expect(button("Mark as resolved").hasAttribute("disabled")).toBe(true);
    click("Use " + choice);
    expect(onChange).not.toHaveBeenCalled();
    expect(onDirty).toHaveBeenLastCalledWith(true);
    expect(screen.queryByText("Mark as resolved")).toBeNull();
    click("Save file");
    expect(onChange).toHaveBeenCalledExactlyOnceWith({
      action: "save",
      content: "header\r\n" + expected + "\r\nend",
    });
  },
);

it("handles manual editing and requires confirmation to discard dirty text", () => {
  const { onClose } = setup();
  click("Edit file");
  const editor = screen.getByLabelText("Resolution text");
  fireEvent.change(editor, { target: { value: "<<<<<<< broken\nunsaved" } });
  expect(button("Save file").hasAttribute("disabled")).toBe(true);
  fireEvent.change(editor, { target: { value: "fixed" } });
  expect(button("Save file").hasAttribute("disabled")).toBe(false);
  click("Close");
  expect(onClose).not.toHaveBeenCalled();
  click("Cancel");
  expect(
    (screen.getByLabelText("Resolution text") as HTMLTextAreaElement).value,
  ).toBe("fixed");
  click("Close");
  click("Discard edits");
  expect(onClose).toHaveBeenCalledOnce();
});

it("offers only legal actions and distinguishes deleting the local copy from recording a missing file", () => {
  expect(getConflictResolutions({ ...file, text: null })).toEqual([
    "keep_deletion",
  ]);
  expect(getConflictResolutions({ ...file, kind: "deleted_by_us" })).toEqual([
    "keep_file",
    "keep_deletion",
  ]);
  expect(getConflictResolutions(file)).toEqual(["mark_resolved"]);
  const { onChange } = setup({
    ...file,
    kind: "deleted_by_them",
    text: "local",
  });
  click("Keep deletion");
  expect(onChange).not.toHaveBeenCalled();
  expect(screen.getByText(/cannot be undone/)).toBeTruthy();
  click("Delete and stage");
  expect(onChange).toHaveBeenCalledExactlyOnceWith({ action: "keep_deletion" });
});

it("doesn't bridge markers across blocks or lose untouched mixed line endings", () => {
  const multiple = initial + "\n<<<<<<< HEAD\na\n=======\nb\n>>>>>>> branch";
  const blocks = findGitConflictBlocks(multiple, "file");
  expect(resolveBlock(multiple, blocks[1]!, "Incoming")).toBe(initial + "\nb");
  expect(editedText("first\nsecond\r\nlast", "first\nsecond\nedited")).toBe(
    "first\nsecond\r\nedited",
  );
});
