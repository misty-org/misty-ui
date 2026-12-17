import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ComposerStashMenu } from "./ComposerStashMenu";

afterEach(cleanup);

it("labels an excerpt-only stash with the selected text", () => {
  const restore = vi.fn();
  render(
    <ComposerStashMenu
      open
      entries={[
        {
          id: "quote",
          prompt: "",
          reply: { text: "Selected\n words" },
          attachments: [],
          createdAt: new Date().toISOString(),
        },
      ]}
      onOpenChange={vi.fn()}
      onRestore={restore}
      onDelete={vi.fn()}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Restore Selected words" }));
  expect(restore).toHaveBeenCalledWith("quote");
});
const entries = [
  {
    id: "1",
    prompt: "  Save\n  this",
    createdAt: new Date().toISOString(),
    attachments: [],
  },
  {
    id: "2",
    prompt: "",
    createdAt: new Date().toISOString(),
    attachments: [{ name: "one.png" }],
  },
];

it("wraps between real prompts and requires confirmation before deletion", () => {
  const restore = vi.fn();
  const remove = vi.fn();
  render(
    <ComposerStashMenu
      open
      entries={entries}
      onOpenChange={vi.fn()}
      onRestore={restore}
      onDelete={remove}
    />,
  );
  const first = screen.getByRole("button", { name: "Restore Save this" });
  const last = screen.getByRole("button", { name: "Restore one.png" });
  first.focus();
  fireEvent.keyDown(first, { key: "ArrowUp" });
  expect(document.activeElement).toBe(last);
  fireEvent.keyDown(last, { key: "Backspace", metaKey: true });
  expect(remove).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  expect(remove).toHaveBeenCalledWith("2");
  expect(restore).not.toHaveBeenCalled();
  fireEvent.click(first);
  expect(restore).toHaveBeenCalledWith("1");
});
