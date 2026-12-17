import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { LocalPromptDraft, LocalDraftHandoff } from "./LocalPromptDraft";

afterEach(cleanup);
it("keeps an editable unsaved copy separate from the saved link", () => {
  const save = vi.fn(),
    copy = vi.fn(),
    onSaveCopy = vi.fn();
  render(
    <LocalPromptDraft
      savedAt={1700000000000}
      spaceName="Test"
      prompt="Edited prompt"
      dirty
      busy={false}
      onChange={vi.fn()}
      onSave={save}
      onCopy={copy}
      onDiscard={vi.fn()}
      onOpenList={vi.fn()}
      onSaveCopy={onSaveCopy}
    />,
  );
  expect(
    screen.getByText(/Saved drafts exclude files, quotes and browser context/),
  ).toBeTruthy();
  fireEvent.click(
    screen.getByRole("button", { name: "Copy local draft link" }),
  );
  expect(copy).not.toHaveBeenCalled();
  const input = screen.getByRole("textbox", { name: "Prompt" });
  fireEvent.keyDown(input, { key: "Enter" });
  expect(save).not.toHaveBeenCalled();
  fireEvent.keyDown(input, { key: "s", ctrlKey: true });
  expect(save).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole("button", { name: "Save a copy" }));
  expect(onSaveCopy).toHaveBeenCalledOnce();
});
it("never preselects a target when creating an empty thread", () => {
  const confirm = vi.fn();
  render(
    <LocalDraftHandoff
      kind="new"
      options={[{ value: "0", label: "Test" }]}
      choice=""
      busy={false}
      onLoad={vi.fn()}
      onChoice={vi.fn()}
      onConfirm={confirm}
      onCancel={vi.fn()}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Create empty thread" }));
  expect(confirm).not.toHaveBeenCalled();
});
