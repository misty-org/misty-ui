import { act, createRef } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  WorkspaceFileTree,
  type WorkspaceFileTreeCommands,
} from "../desktop/src/navigation/workspaces/WorkspaceFileTree";
import { menuClosed } from "./menuClosed";

afterEach(cleanup);
const folder = { name: "src", isDir: true };
const file = { name: "demo.ts", isDir: false };
const button = (name: string) => screen.getByRole("button", { name });

it("expands only the requested directory and navigates parent and child rows by keyboard", async () => {
  const list = vi.fn(async (path: string) => (path ? [file] : [folder]));
  const onOpen = vi.fn();
  const onQuickOpen = vi.fn();
  render(
    <WorkspaceFileTree
      title="Preview"
      list={list}
      onOpen={onOpen}
      onQuickOpen={onQuickOpen}
    />,
  );
  const row = await screen.findByRole("button", { name: "Expand src" });
  expect(list).toHaveBeenCalledExactlyOnceWith("");
  row.focus();
  fireEvent.keyDown(row, { key: "ArrowRight" });
  const next = await screen.findByRole("button", { name: "Open src/demo.ts" });
  expect(list).toHaveBeenCalledWith("src");
  fireEvent.keyDown(row, { key: "ArrowRight" });
  expect(document.activeElement).toBe(next);
  fireEvent.keyDown(next, { key: "ArrowLeft" });
  expect(document.activeElement).toBe(row);
  fireEvent.click(next);
  expect(onOpen).toHaveBeenCalledExactlyOnceWith("src/demo.ts");
  fireEvent.click(button("Quick Open files"));
  expect(onQuickOpen).toHaveBeenCalledOnce();
  fireEvent.click(button("Collapse folders"));
  expect(screen.queryByRole("button", { name: "Open src/demo.ts" })).toBeNull();
});

it("shows files made elsewhere in place, without closing folders or moving focus", async () => {
  let made = false;
  const list = vi.fn(async (path: string) =>
    path
      ? [file]
      : made
        ? [folder, { name: "new.ts", isDir: false }]
        : [folder],
  );
  const tree = (liveRevision: number) => (
    <WorkspaceFileTree
      title="Preview"
      list={list}
      liveRevision={liveRevision}
      onOpen={vi.fn()}
      onQuickOpen={vi.fn()}
    />
  );
  const view = render(tree(0));
  fireEvent.click(await screen.findByRole("button", { name: "Expand src" }));
  const open = await screen.findByRole("button", { name: "Open src/demo.ts" });
  open.focus();
  expect(list).toHaveBeenCalledTimes(2);
  made = true;
  view.rerender(tree(1));
  await screen.findByRole("button", { name: "Open new.ts" });
  expect(button("Open src/demo.ts")).toBe(open);
  expect(document.activeElement).toBe(open);
  list.mockRejectedValue(new Error("busy"));
  await act(async () => view.rerender(tree(2)));
  expect(button("Open src/demo.ts")).toBe(open);
});

it("reveals a deeply nested selection and retries a denied listing on demand", async () => {
  const list = vi
    .fn(async (path: string) => (path ? [file] : [folder]))
    .mockRejectedValueOnce(new Error("not authorized"));
  render(
    <WorkspaceFileTree
      selected="src/demo.ts"
      title="Preview"
      list={list}
      onOpen={vi.fn()}
      onQuickOpen={vi.fn()}
    />,
  );
  fireEvent.click(await screen.findByRole("button", { name: "Retry folder" }));
  const fileButton = await screen.findByRole("button", {
    name: "Open src/demo.ts",
  });
  expect(fileButton.closest("[data-selected]")).toBeTruthy();
});

it("finds in a selected folder with a literal root-anchored expression", async () => {
  const search = vi.fn().mockResolvedValue([]);
  const escapedFolder = { name: "a,b[1]", isDir: true };
  const index = vi.fn().mockResolvedValue(() => ({
    matches: [
      {
        relativePath: "other/needle.ts",
        name: "needle.ts",
        dir: "other",
        ranges: [],
      },
    ],
    total: 1,
  }));
  render(
    <WorkspaceFileTree
      title="Workspace"
      list={async () => [escapedFolder]}
      onOpen={vi.fn()}
      onQuickOpen={vi.fn()}
      search={{ search, index, onOpen: vi.fn() }}
    />,
  );
  fireEvent.keyDown(
    await screen.findByRole("button", { name: "Actions for a,b[1]" }),
    { key: "Enter" },
  );
  fireEvent.click(
    await screen.findByRole("menuitem", { name: "Find in folder" }),
  );
  const input = (await screen.findByLabelText(
    "Files to include",
  )) as HTMLInputElement;
  expect(input.value).toBe("a\\,b\\[1\\]/**");
  const field = screen.getByRole("combobox", {
    name: "Search workspace files",
  });
  fireEvent.change(field, { target: { value: "needle" } });
  expect(
    screen.queryByRole("option", { name: "Open other/needle.ts" }),
  ).toBeNull();
  fireEvent.keyDown(field, { key: "Enter" });
  expect(search).toHaveBeenCalledExactlyOnceWith(
    "needle",
    expect.objectContaining({ include: input.value }),
  );
  await screen.findByText("No matching text");
});

it("opens result commands by keyboard and copies the match location instead of the hidden tree selection", async () => {
  const copy = vi.fn();
  const reveal = vi.fn();
  const search = vi
    .fn()
    .mockResolvedValue([
      { path: "src/demo.ts", line: 7, column: 2, text: "needle" },
    ]);
  const index = vi.fn().mockResolvedValue(() => ({
    matches: [
      {
        relativePath: "src/name.ts",
        name: "name.ts",
        dir: "src",
        ranges: [],
      },
    ],
    total: 1,
  }));
  render(
    <WorkspaceFileTree
      title="Workspace"
      selected="other.ts"
      list={async () => [folder]}
      onOpen={vi.fn()}
      onQuickOpen={vi.fn()}
      onCopyPath={copy}
      onReveal={reveal}
      search={{ search, index, onOpen: vi.fn() }}
    />,
  );
  fireEvent.click(button("Search files"));
  const field = screen.getByRole("combobox", {
    name: "Search workspace files",
  });
  fireEvent.change(field, { target: { value: "needle" } });
  fireEvent.keyDown(field, { key: "Enter", ctrlKey: true });
  await screen.findByRole("option", { name: "Open src/demo.ts:7" });
  fireEvent.keyDown(field, { key: "F10", shiftKey: true });
  fireEvent.click(
    await screen.findByRole("menuitem", { name: "Copy location" }),
  );
  expect(copy).toHaveBeenCalledExactlyOnceWith("src/demo.ts", false, 7);
  await menuClosed();
  fireEvent.keyDown(button("Actions for src/name.ts"), { key: "Enter" });
  fireEvent.click(
    await screen.findByRole("menuitem", { name: "Show in folder" }),
  );
  expect(reveal).toHaveBeenCalledExactlyOnceWith("src/name.ts");
});

it("exposes the matching file commands without losing the current search", async () => {
  const ref = createRef<WorkspaceFileTreeCommands>();
  const onCopyPath = vi.fn();
  render(
    <WorkspaceFileTree
      title="Checkout"
      commandsRef={ref}
      list={async () => [{ name: ".dot", isDir: false }, file]}
      onOpen={vi.fn()}
      onQuickOpen={vi.fn()}
      selected="demo.ts"
      onCopyPath={onCopyPath}
      search={{
        search: vi.fn(),
        index: vi.fn().mockResolvedValue(() => ({ matches: [], total: 0 })),
        onOpen: vi.fn(),
      }}
    />,
  );
  (await screen.findByRole("button", { name: "Open .dot" })).focus();
  act(() => ref.current!.toggleDotfiles());
  expect(document.activeElement).toBe(button("Open demo.ts"));
  expect(screen.queryByRole("button", { name: "Open .dot" })).toBeNull();
  act(() => ref.current!.focus());
  expect(document.activeElement).toBe(button("Open demo.ts"));
  act(() => ref.current!.copy?.(false));
  expect(onCopyPath).toHaveBeenCalledWith("demo.ts", false);
  act(() => ref.current!.search());
  const search = screen.getByLabelText("Search workspace files");
  fireEvent.change(search, { target: { value: "needle" } });
  act(() => ref.current!.search());
  expect(screen.getByDisplayValue("needle")).toBe(search);
  act(() => ref.current!.focus());
  expect(screen.queryByLabelText("Search workspace files")).toBeNull();
});

it("copies the focused row and reviews its exact revision before Trash", async () => {
  const ref = createRef<WorkspaceFileTreeCommands>();
  const submit = vi.fn(async () => true);
  const prepareAction = vi.fn(() => submit);
  const copy = vi.fn();
  render(
    <WorkspaceFileTree
      title="Preview"
      commandsRef={ref}
      list={async (path) =>
        path
          ? [{ ...file, mutationRevision: "child" }]
          : [{ ...folder, mutationRevision: "parent" }]
      }
      onOpen={vi.fn()}
      onQuickOpen={vi.fn()}
      onCopyPath={copy}
      prepareAction={prepareAction}
    />,
  );
  const parent = await screen.findByRole("button", { name: "Expand src" });
  parent.focus();
  act(() => ref.current?.copy?.(true));
  expect(copy).toHaveBeenCalledWith("src", true);
  fireEvent.click(parent);
  const child = await screen.findByRole("button", { name: "Open src/demo.ts" });
  child.focus();
  fireEvent.keyDown(child, { key: "Delete", repeat: true });
  fireEvent.keyDown(child, { key: "Delete", shiftKey: true });
  fireEvent.keyDown(parent, { key: "Delete" });
  expect(prepareAction).not.toHaveBeenCalled();
  fireEvent.keyDown(child, { key: "Delete" });
  expect(prepareAction).toHaveBeenCalledExactlyOnceWith({
    action: "trash",
    relative: "src/demo.ts",
    expected: "child",
    isDir: false,
  });
  expect(submit).not.toHaveBeenCalled();
  fireEvent.click(await screen.findByRole("button", { name: "Move to Trash" }));
  expect(submit).toHaveBeenCalledOnce();
});

it("ignores Delete when the local host supplied no revision", async () => {
  const prepareAction = vi.fn(() => vi.fn());
  render(
    <WorkspaceFileTree
      title="Preview"
      list={async () => [file]}
      onOpen={vi.fn()}
      onQuickOpen={vi.fn()}
      prepareAction={prepareAction}
    />,
  );
  const row = await screen.findByRole("button", { name: "Open demo.ts" });
  row.focus();
  fireEvent.keyDown(row, { key: "Delete" });
  expect(prepareAction).not.toHaveBeenCalled();
});
