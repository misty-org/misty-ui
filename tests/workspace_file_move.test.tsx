// Orca drag/drop and directory selection against the mounted Misty Explorer.
// The fake host records reviews and never touches a real file.
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  WorkspaceFileTree,
  type WorkspaceFileChoice,
  type WorkspaceFileEntry,
} from "../src/navigation/workspaces/WorkspaceFileTree";
import {
  cannotEnter,
  moveConflict,
  moveLimit,
} from "../src/navigation/workspaces/file_explorer_move";

const add = /mac/i.test(navigator.platform || navigator.userAgent)
  ? { metaKey: true }
  : { ctrlKey: true };
const file = (name: string, isDir = false) => ({
  name,
  isDir,
  mutationRevision: name + "-v1",
});
const directory = (name: string) => file(name, true);
const choices = (relative: string, isDir = false) => ({
  relative,
  isDir,
  expected: relative.split("/").at(-1) + "-v1",
});
const rows: Record<string, WorkspaceFileEntry[]> = {
  "": [
    directory("src"),
    directory("dest"),
    directory("conflict"),
    directory("bad"),
    { name: "locked", isDir: true },
    file("one"),
    file("two"),
  ],
  src: [directory("app"), file("child")],
  dest: [directory("nested"), file("neighbor")],
  conflict: [file("ONE")],
  bad: [],
};
async function setup() {
  const submit = vi.fn(async (_dir: string, _revision?: string) => {});
  const prepare = vi.fn((_items: readonly WorkspaceFileChoice[]) => submit);
  const batch = vi.fn(async () => {});
  const single = vi.fn(async () => true);
  const prepareAction = vi.fn(() => single);
  const prepareBatch = vi.fn(() => batch);
  const open = vi.fn();
  const list = vi.fn(async (path: string) => {
    if (path === "bad") throw Error("sensitive");
    return rows[path] ?? [];
  });
  const view = (revision = 0, enabled = true) => (
    <WorkspaceFileTree
      title="Workspace"
      selected={undefined}
      sourceRevision={revision}
      onOpen={open}
      list={list}
      onQuickOpen={vi.fn()}
      prepareAction={prepareAction}
      prepareBatch={prepareBatch}
      prepareMove={enabled ? prepare : undefined}
    />
  );
  const result = render(view());
  const first = await screen.findByRole("button", { name: "Open one" });
  const container = first.closest("[data-file-tree-row]")!.parentElement!;
  container.getBoundingClientRect = () => new DOMRect(8, 10, 285, 300);
  return {
    list,
    first,
    prepare,
    submit,
    open,
    batch,
    single,
    prepareAction,
    prepareBatch,
    container,
    refresh: () => result.rerender(view(1)),
    disable: () => result.rerender(view(0, false)),
  };
}

const button = (name: string) => screen.getByRole("button", { name });
const nav = (name: string) => screen.findByRole("button", { name });
const move = () => button("Move here");
function key(row: HTMLElement, k: string, extra = {}) {
  row.focus();
  fireEvent.keyDown(row, { key: k, ...extra });
}
async function menu(name: string, item: string) {
  fireEvent.keyDown(button(name), { key: "Enter" });
  fireEvent.click(await screen.findByRole("menuitem", { name: item }));
}
async function next(name: string) {
  const target = await nav(name);
  fireEvent.click(target);
}
function drag(from: HTMLElement, to: Element) {
  const hit = vi.fn(() => [to]);
  Object.defineProperty(document, "elementsFromPoint", {
    value: hit,
    configurable: true,
  });
  fireEvent.pointerDown(from, {
    button: 0,
    buttons: 1,
    pointerId: 7,
    isPrimary: true,
    pointerType: "mouse",
    clientX: 25,
    clientY: 80,
  });
  fireEvent.pointerMove(window, {
    buttons: 1,
    pointerId: 7,
    clientX: 90,
    clientY: 144,
  });
  return {
    hit,
    drop: () =>
      fireEvent.pointerUp(window, { pointerId: 7, clientX: 90, clientY: 144 }),
  };
}
afterEach(() => {
  cleanup();
  Reflect.deleteProperty(document, "elementsFromPoint");
  vi.useRealTimers();
});

it("opens a destination review on drop and never opens a file or writes before confirmation", async () => {
  const { first, open, prepare, submit } = await setup();
  const target = button("Expand dest");
  drag(first, target).drop();
  expect(await screen.findByRole("dialog")).toBeTruthy();
  expect(prepare).toHaveBeenCalledExactlyOnceWith([choices("one")]);
  expect(screen.getByLabelText("Destination").textContent).toBe("dest");
  await nav("nested");
  expect(open).not.toHaveBeenCalled();
  expect(submit).not.toHaveBeenCalled();
  fireEvent.click(move());
  await waitFor(() =>
    expect(submit).toHaveBeenCalledExactlyOnceWith("dest", "dest-v1"),
  );
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});
it("expands a hovered folder after Orca’s dwell and uses a file’s parent as its drop target", async () => {
  const { first, submit, list } = await setup();
  const folder = button("Expand dest");
  vi.useFakeTimers();
  const action = drag(first, folder);
  act(() => vi.advanceTimersByTime(470));
  expect(list).not.toHaveBeenCalledWith("dest");
  await act(async () => {
    await vi.advanceTimersByTimeAsync(65);
  });
  expect(list).toHaveBeenCalledWith("dest");
  action.hit.mockReturnValue([button("Open dest/neighbor")]);
  action.drop();
  vi.useRealTimers();
  await nav("nested");
  expect(screen.getByLabelText("Destination").textContent).toBe("dest");
  fireEvent.click(button("Cancel"));
  expect(submit).not.toHaveBeenCalled();
});
it("drops into root on background and keeps all multi-drag source revisions", async () => {
  const { prepare, submit, container } = await setup();
  fireEvent.click(button("Expand src"));
  const child = await nav("Open src/child");
  fireEvent.click(child);
  fireEvent.click(button("Expand src/app"), add);
  drag(child, container).drop();
  await nav("dest");
  expect(prepare).toHaveBeenCalledExactlyOnceWith([
    choices("src/app", true),
    choices("src/child"),
  ]);
  expect(screen.getByLabelText("Destination").textContent).toBe(
    "Workspace root",
  );
  expect(within(screen.getByRole("dialog")).queryByText("one")).toBeNull();
  fireEvent.click(move());
  await waitFor(() =>
    expect(submit).toHaveBeenCalledExactlyOnceWith("", undefined),
  );
});
it.each(["cancel", "blur", "outside", "same", "self", "revision"])(
  "does not retarget a %s drag",
  async (reason) => {
    const { first, refresh, prepare, submit } = await setup();
    const folder = button("Expand dest");
    const target =
      reason === "outside"
        ? document.body
        : reason === "same"
          ? button("Open two")
          : folder;
    const action = drag(reason === "self" ? folder : first, target);
    if (reason === "cancel") fireEvent.keyDown(window, { key: "Escape" });
    if (reason === "blur") fireEvent.blur(window);
    if (reason === "revision") refresh();
    action.drop();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(prepare).not.toHaveBeenCalled();
    expect(submit).not.toHaveBeenCalled();
  },
);
it("supports menu, nested destination filter, one level up, and conflict review", async () => {
  const { submit } = await setup();
  await menu("Actions for one", "Move to folder");
  const filter = await screen.findByLabelText("Filter destination folders");
  expect(move().hasAttribute("disabled")).toBe(true);
  expect(button("locked").hasAttribute("disabled")).toBe(true);
  fireEvent.change(filter, { target: { value: "con" } });
  expect(screen.queryByRole("button", { name: "src" })).toBeNull();
  await next("conflict");
  expect(await screen.findByText(/already exists here/)).toBeTruthy();
  expect(move().hasAttribute("disabled")).toBe(true);
  await next("Up one folder");
  await next("bad");
  await screen.findByText(/This folder is unavailable/);
  expect(screen.queryByText("sensitive")).toBeNull();
  await next("Workspace root");
  await next("dest");
  await next("nested");
  await screen.findByText("No subfolders");
  fireEvent.click(move());
  await waitFor(() =>
    expect(submit).toHaveBeenCalledExactlyOnceWith("dest/nested", "nested-v1"),
  );
});
it("reviews selection from the keyboard, keeps both parent and child revisions and limits descendants", async () => {
  const { prepare, submit } = await setup();
  fireEvent.click(button("Expand src"));
  const child = await nav("Open src/child");
  fireEvent.click(child, add);
  key(child, "m");
  const dialog = within(await screen.findByRole("dialog"));
  expect(prepare).toHaveBeenCalledExactlyOnceWith([
    choices("src", true),
    choices("src/child"),
  ]);
  expect(dialog.getByText("src/")).toBeTruthy();
  expect(dialog.queryByText("src/child")).toBeNull();
  expect((await nav("src")).hasAttribute("disabled")).toBe(true);
  await next("dest");
  await nav("nested");
  fireEvent.click(move());
  await waitFor(() => expect(submit).toHaveBeenCalledOnce());
});
it.each(["refresh", "removed"])(
  "requires fresh authority when %s invalidates a review",
  async (kind) => {
    const { first, refresh, disable, submit } = await setup();
    key(first, "m");
    await next("dest");
    await nav("nested");
    expect(move().hasAttribute("disabled")).toBe(false);
    if (kind === "removed") disable();
    else refresh();
    expect(await screen.findByText(/workspace changed/)).toBeTruthy();
    expect(move().hasAttribute("disabled")).toBe(true);
    expect(submit).not.toHaveBeenCalled();
  },
);
it("shows a partial failure and prevents replay from the same confirmation", async () => {
  const { first, submit } = await setup();
  fireEvent.click(first, add);
  fireEvent.click(button("Open two"), add);
  await menu("Selection actions", "Move selected items");
  await next("dest");
  await nav("nested");
  submit.mockRejectedValueOnce(Error("1 of 2 changes confirmed."));
  fireEvent.click(move());
  await screen.findByText(/1 of 2 changes confirmed/);
  fireEvent.click(move());
  expect(submit).toHaveBeenCalledOnce();
});
it("requires a folder duplicate review and retains the single duplicate contract", async () => {
  const { prepareAction, single } = await setup();
  await menu("Actions for src", "Duplicate folder");
  expect(prepareAction).toHaveBeenCalledExactlyOnceWith({
    action: "duplicate",
    ...choices("src", true),
  });
  expect(single).not.toHaveBeenCalled();
  const dialog = within(await screen.findByRole("dialog"));
  fireEvent.click(dialog.getByRole("button", { name: "Duplicate folder" }));
  await waitFor(() => expect(single).toHaveBeenCalledExactlyOnceWith(""));
});
it("reviews mixed duplicates once with D only inside the focused tree", async () => {
  const { first, prepareBatch, batch } = await setup();
  fireEvent.click(first, add);
  fireEvent.click(button("Expand src"), add);
  key(first, "d", { repeat: true });
  key(first, "d", { ctrlKey: true });
  expect(prepareBatch).not.toHaveBeenCalled();
  key(first, "d");
  expect(prepareBatch).toHaveBeenCalledExactlyOnceWith("duplicate", [
    choices("src", true),
    choices("one"),
  ]);
  expect(batch).not.toHaveBeenCalled();
  await next("Duplicate items");
  await waitFor(() => expect(batch).toHaveBeenCalledOnce());
});
it("rejects unsafe receipts, path aliases, recursive and excessive selections", () => {
  const folder = choices("SRC", true);
  expect(cannotEnter([folder], choices("src/sub", true))).toMatch(/subfolders/);
  expect(
    moveConflict([choices("one")], choices("dest", true), [file("ONE")]),
  ).toMatch(/already exists/);
  expect(moveLimit([choices("a/É"), choices("b/e\u0301")])).toMatch(
    /different names/,
  );
  expect(moveLimit(Array(51).fill(folder))).toMatch(/50/);
  expect(moveLimit([{ relative: "test", isDir: true }])).toMatch(/verify/);
  for (const name of [
    ".git",
    "x/../test",
    "C:drive",
    "a\\b",
    "./name",
    "x\u202Ey",
  ])
    expect(moveLimit([choices(name)])).toMatch(/verify/);
});
it("distinguishes limited text-file Undo from folders and confirms each trash review", async () => {
  const { first, submit, single, batch } = await setup();
  key(first, "Delete");
  const singleReview = within(await screen.findByRole("alertdialog"));
  expect(singleReview.getByText(/1 MiB for 30 minutes/)).toBeTruthy();
  expect(single).not.toHaveBeenCalled();
  fireEvent.click(singleReview.getByRole("button", { name: "Cancel" }));
  fireEvent.click(first, add);
  fireEvent.click(button("Expand src"), add);
  key(first, "Delete");
  const mixedReview = within(await screen.findByRole("alertdialog"));
  expect(
    mixedReview.getByText(/Misty can’t undo folder removal/).textContent,
  ).toMatch(/newest first/);
  expect(batch).not.toHaveBeenCalled();
  expect(submit).not.toHaveBeenCalled();
});
