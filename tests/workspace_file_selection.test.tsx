// Orca file-explorer-selection and useFileExplorerKeys with the mounted Misty tree.
import { act, createRef } from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  WorkspaceFileTree,
  type WorkspaceFileTreeCommands,
} from "../src/navigation/workspaces/WorkspaceFileTree";
import {
  getFileExplorerSelectionMode,
  selectDeletionRoots,
} from "../src/navigation/workspaces/file_explorer_selection";
import { batchLimit } from "../src/navigation/workspaces/WorkspaceFileBatch";
afterEach(cleanup);
const option = /mac/i.test(navigator.platform || navigator.userAgent)
  ? { metaKey: true }
  : { ctrlKey: true };
const item = (name: string, isDir = false) => ({
  name,
  isDir,
  mutationRevision: name + "-v1",
});
const items = [item("src", true), item("a"), item("b"), item("c"), item("d")];
function setup(
  list = vi.fn(async (path: string) => (path ? [item("nested")] : items)),
) {
  const commands = createRef<WorkspaceFileTreeCommands>();
  const submit = vi.fn(async () => {});
  const prepare = vi.fn(() => submit);
  const open = vi.fn();
  const copy = vi.fn();
  const view = (rev = 0) => (
    <WorkspaceFileTree
      title="Demo"
      list={list}
      sourceRevision={rev}
      onOpen={open}
      onQuickOpen={vi.fn()}
      onCopyPath={copy}
      prepareBatch={prepare}
      commandsRef={commands}
    />
  );
  const result = render(view());
  return {
    commands,
    copy,
    prepare,
    submit,
    open,
    refresh: () => result.rerender(view(1)),
  };
}
const row = (name: string) => screen.findByRole("button", { name });
const file = (name: string) => row("Open " + name);
const click = async (name: string) => fireEvent.click(await row(name));
const menu = async (name: string) =>
  fireEvent.keyDown(await row(name), { key: "Enter" });
const choose = async (name: string) =>
  fireEvent.click(await screen.findByRole("menuitem", { name }));
const pressed = (row: HTMLElement) => row.getAttribute("aria-pressed");
it("ports each platform's additive range and secondary selection conventions", () => {
  const keys = { metaKey: true, ctrlKey: false, shiftKey: true };
  expect(getFileExplorerSelectionMode(keys, true)).toBe("additive-range");
  expect(getFileExplorerSelectionMode(keys, false)).toBe("range");
  expect(
    getFileExplorerSelectionMode(
      { ...keys, metaKey: false, ctrlKey: true },
      false,
    ),
  ).toBe("additive-range");
});
it("combines toggles and additive ranges without opening files or hijacking single-path copy", async () => {
  const { commands, prepare, submit, open, copy } = setup();
  const a = await file("a"),
    b = await file("b"),
    c = await file("c"),
    d = await file("d");
  fireEvent.click(a, option);
  fireEvent.click(c, option);
  fireEvent.click(d, { ...option, shiftKey: true });
  expect([a, b, c, d].map(pressed)).toEqual(["true", "false", "true", "true"]);
  expect(open).not.toHaveBeenCalled();
  act(() => b.focus());
  await act(async () => commands.current?.copy?.(true));
  expect(prepare).toHaveBeenCalledExactlyOnceWith(
    "copyAbsolute",
    ["a", "c", "d"].map((relative) => ({
      relative,
      isDir: false,
      expected: relative + "-v1",
    })),
  );
  expect(submit).toHaveBeenCalledOnce();
  expect(copy).not.toHaveBeenCalled();
  fireEvent.keyDown(b, { key: "Escape" });
  expect(pressed(a)).toBeNull();
  commands.current?.copy?.(false);
  expect(copy).toHaveBeenCalledExactlyOnceWith("b", false);
  fireEvent.click(a);
  fireEvent.click(b, option);
  expect(pressed(a)).toBe("true");
  expect(open).toHaveBeenCalledExactlyOnceWith("a");
});
it("extends a live visible range through expanded children and discards it on collapse or refresh", async () => {
  const { refresh, open } = setup();
  await click("Expand src");
  const nested = await file("src/nested");
  act(() => nested.focus());
  fireEvent.keyDown(nested, { key: "ArrowDown", shiftKey: true });
  expect(document.activeElement).toBe(await file("a"));
  expect(screen.getByText("2 selected")).toBeTruthy();
  fireEvent.keyDown(await file("a"), { key: "End", shiftKey: true });
  expect(screen.getByText("5 selected")).toBeTruthy();
  expect(open).not.toHaveBeenCalled();
  await click("Collapse folders");
  expect(
    screen.queryByRole("button", { name: "Selection actions" }),
  ).toBeNull();
  fireEvent.click(await file("a"), option);
  refresh();
  expect(
    screen.queryByRole("button", { name: "Selection actions" }),
  ).toBeNull();
});
it("supports manual selection with no modifier and waits for explicit duplicate review", async () => {
  const { open, submit, prepare } = setup();
  await menu("File display options");
  await choose("Select multiple items");
  await click("Open b");
  await click("Open a");
  expect(open).not.toHaveBeenCalled();
  await menu("Selection actions");
  await choose("Duplicate selected files");
  const dialog = within(await screen.findByRole("dialog"));
  expect(dialog.getByText("a")).toBeTruthy();
  expect(dialog.getByText("b")).toBeTruthy();
  expect(prepare).toHaveBeenCalledWith("duplicate", expect.any(Array));
  expect(submit).not.toHaveBeenCalled();
  fireEvent.click(dialog.getByRole("button", { name: "Duplicate files" }));
  await waitFor(() => expect(submit).toHaveBeenCalledOnce());
});
it("keeps selection while opening a member context menu, excluding unselected entries", async () => {
  const { prepare, submit } = setup();
  fireEvent.click(await file("a"), option);
  fireEvent.click(await file("c"), option);
  await menu("Actions for c");
  await choose("Open selected files");
  expect(prepare).toHaveBeenCalledWith(
    "open",
    ["a", "c"].map((relative) => ({
      relative,
      isDir: false,
      expected: relative + "-v1",
    })),
  );
  await waitFor(() => expect(submit).toHaveBeenCalledOnce());
});
it("permits reviewed folder copies while rejecting directory opens, missing revisions and oversize writes", () => {
  const a = { relative: "top", isDir: true, expected: "a" };
  const b = { relative: "top/nested", isDir: false, expected: "b" };
  const other = { relative: "toplevel", isDir: false };
  expect(selectDeletionRoots([b, a, other])).toEqual([a, other]);
  expect(batchLimit("duplicate", [a])).toBeUndefined();
  expect(batchLimit("open", [a])).toMatch(/files only/);
  expect(batchLimit("duplicate", [{ ...a, expected: undefined }])).toMatch(
    /verify/,
  );
  expect(batchLimit("trash", [other])).toMatch(/verify/);
  expect(batchLimit("duplicate", Array(51).fill(b))).toMatch(/50/);
  expect(batchLimit("open", Array(21).fill(b))).toMatch(/20/);
});
