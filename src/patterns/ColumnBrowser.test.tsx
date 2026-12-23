import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import * as React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { MenuItem } from "../overlays/MenuItem";
import { ColumnBrowser, type ColumnBrowserColumn, type ColumnBrowserRow } from "./ColumnBrowser";
import { columnRowDomId } from "./ColumnBrowserColumn";
import type { CollectionDrag } from "./collection/collection_drag";

const originalElementsFromPoint = document.elementsFromPoint;

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  document.elementsFromPoint = originalElementsFromPoint;
  await new Promise((resolve) => setTimeout(resolve, 0));
});

const tree: Record<string, ColumnBrowserRow[]> = {
  root: [
    { id: "docs", label: "Docs", folder: true },
    { id: "pics", label: "Pictures", folder: true, marks: <span>tag</span> },
    { id: "notes", label: "notes.txt", folder: false, icon: <span>icon</span>, dim: true },
  ],
  docs: [
    { id: "plan", label: "plan.md", folder: false },
    { id: "spec", label: "spec.md", folder: false },
  ],
  pics: [],
};

type Props = {
  onSelect?: (column: number, id: string) => void;
  onOpen?: (column: number, id: string) => void;
  menu?: (column: number, id: string) => React.ReactNode;
  drag?: CollectionDrag;
  start?: string[][];
};

function Browser({ onSelect, onOpen = () => {}, menu, drag, start = [["docs"], []] }: Props) {
  const [picked, setPicked] = React.useState<string[][]>(start);
  const columns: ColumnBrowserColumn[] = [{ id: "root", rows: tree.root, selected: picked[0] ?? [] }];
  const open = picked[0]?.length === 1 ? picked[0][0] : undefined;
  if (open && tree[open]) columns.push({ id: open, rows: tree[open], selected: picked[1] ?? [] });
  const file = picked[1]?.[0] ?? (open && !tree[open] ? open : undefined);
  return (
    <ColumnBrowser
      label="Columns"
      columns={columns}
      onSelect={(column, id) => {
        onSelect?.(column, id);
        setPicked((now) => (column === 0 ? [[id], []] : [now[0], [id]]));
      }}
      onOpen={onOpen}
      menu={menu}
      drag={drag}
      preview={file ? <span>Preview of {file}</span> : undefined}
    />
  );
}

const column = (index: number) => screen.getByRole("listbox", { name: `Columns: column ${index + 1}` });

it("lists each open folder in a column, the folder picked in one listed in the next", () => {
  render(<Browser />);
  expect(screen.getByRole("group", { name: "Columns" })).toBeTruthy();
  const first = column(0);
  expect(within(first).getAllByRole("option").map((row) => row.textContent)).toEqual([
    "Docs",
    "Picturestag",
    "iconnotes.txt",
  ]);
  expect(within(first).getByRole("option", { name: "Docs" }).getAttribute("aria-selected")).toBe("true");
  expect(first.getAttribute("tabindex")).toBe("0");
  expect(first.getAttribute("aria-activedescendant")).toMatch(/-c0-r0$/);
  expect(within(column(1)).getAllByRole("option")).toHaveLength(2);
  expect(column(1).getAttribute("tabindex")).toBe("-1");
});

it("picks a row with a click and opens it with a double-click", () => {
  const onSelect = vi.fn();
  const onOpen = vi.fn();
  render(<Browser onSelect={onSelect} onOpen={onOpen} />);
  fireEvent.click(within(column(1)).getByRole("option", { name: "spec.md" }));
  expect(onSelect).toHaveBeenCalledWith(1, "spec");
  expect(screen.getByText("Preview of spec")).toBeTruthy();
  expect(column(1).getAttribute("tabindex")).toBe("0");
  fireEvent.doubleClick(within(column(1)).getByRole("option", { name: "spec.md" }));
  expect(onOpen).toHaveBeenCalledWith(1, "spec");
});

it("moves with the arrow keys, into and out of folders, and opens with Enter or ⌘↓", () => {
  const onSelect = vi.fn();
  const onOpen = vi.fn();
  render(<Browser onSelect={onSelect} onOpen={onOpen} />);
  fireEvent.keyDown(column(0), { key: "ArrowUp" });
  expect(onSelect).not.toHaveBeenCalled();
  fireEvent.keyDown(column(0), { key: "ArrowDown" });
  expect(onSelect).toHaveBeenLastCalledWith(0, "pics");
  fireEvent.keyDown(column(0), { key: "End" });
  expect(onSelect).toHaveBeenLastCalledWith(0, "notes");
  expect(screen.queryByRole("listbox", { name: "Columns: column 2" })).toBeNull();
  fireEvent.keyDown(column(0), { key: "ArrowRight" });
  expect(onSelect).toHaveBeenCalledTimes(2);
  fireEvent.keyDown(column(0), { key: "Home" });
  expect(onSelect).toHaveBeenLastCalledWith(0, "docs");
  fireEvent.keyDown(column(0), { key: "ArrowRight" });
  expect(onSelect).toHaveBeenLastCalledWith(1, "plan");
  expect(document.activeElement).toBe(column(1));
  fireEvent.keyDown(column(1), { key: "ArrowDown" });
  expect(onSelect).toHaveBeenLastCalledWith(1, "spec");
  fireEvent.keyDown(column(1), { key: "ArrowDown" });
  expect(onSelect).toHaveBeenCalledTimes(5);
  fireEvent.keyDown(column(1), { key: "Enter" });
  expect(onOpen).toHaveBeenLastCalledWith(1, "spec");
  fireEvent.keyDown(column(1), { key: "ArrowDown", metaKey: true });
  expect(onOpen).toHaveBeenCalledTimes(2);
  fireEvent.keyDown(column(1), { key: "ArrowLeft" });
  expect(onSelect).toHaveBeenLastCalledWith(0, "docs");
  expect(document.activeElement).toBe(column(0));
  fireEvent.keyDown(column(0), { key: "ArrowLeft" });
  fireEvent.keyDown(column(0), { key: "x" });
  expect(onSelect).toHaveBeenCalledTimes(6);
});

it("starts from the first or last row when nothing is picked in a column", () => {
  const onSelect = vi.fn();
  const onOpen = vi.fn();
  render(<Browser onSelect={onSelect} onOpen={onOpen} start={[[], []]} />);
  fireEvent.keyDown(column(0), { key: "Enter" });
  expect(onOpen).not.toHaveBeenCalled();
  fireEvent.keyDown(column(0), { key: "ArrowUp" });
  expect(onSelect).toHaveBeenLastCalledWith(0, "notes");
  cleanup();
  render(<Browser onSelect={onSelect} start={[[], []]} />);
  fireEvent.keyDown(column(0), { key: "ArrowDown" });
  expect(onSelect).toHaveBeenLastCalledWith(0, "docs");
});

it("ignores keys pressed on a row rather than its column", () => {
  const onSelect = vi.fn();
  render(<Browser onSelect={onSelect} />);
  fireEvent.keyDown(within(column(0)).getByRole("option", { name: "Docs" }), { key: "ArrowDown" });
  expect(onSelect).not.toHaveBeenCalled();
});

it("enters an empty folder without picking anything in it", () => {
  const onSelect = vi.fn();
  render(<Browser onSelect={onSelect} start={[["pics"], []]} />);
  expect(within(column(1)).queryAllByRole("option")).toHaveLength(0);
  fireEvent.keyDown(column(0), { key: "ArrowRight" });
  expect(document.activeElement).toBe(column(1));
  expect(onSelect).not.toHaveBeenCalled();
  fireEvent.keyDown(column(1), { key: "ArrowDown" });
  expect(onSelect).not.toHaveBeenCalled();
});

it("shows a loading column as rows to come and a failed one as its reason", () => {
  render(
    <ColumnBrowser
      label="Columns"
      columns={[
        { id: "a", rows: null, selected: [] },
        { id: "b", rows: null, error: "Couldn't read this folder", selected: [] },
      ]}
      onSelect={() => {}}
      onOpen={() => {}}
    />,
  );
  expect(column(0).getAttribute("aria-busy")).toBe("true");
  expect(column(1).getAttribute("aria-busy")).toBeNull();
  expect(within(column(1)).getByText("Couldn't read this folder")).toBeTruthy();
});

it("draws nothing for no columns", () => {
  render(<ColumnBrowser label="Empty" columns={[]} onSelect={() => {}} onOpen={() => {}} />);
  expect(screen.getByRole("group", { name: "Empty" }).children).toHaveLength(0);
});

it("opens a row's menu on a right-click, picking it first", () => {
  const onSelect = vi.fn();
  const rename = vi.fn();
  const menu = vi.fn((index: number, id: string) => (
    <MenuItem label={`Rename ${id}`} onSelect={() => rename(index, id)} />
  ));
  render(<Browser onSelect={onSelect} menu={menu} />);
  fireEvent.contextMenu(within(column(0)).getByRole("option", { name: /^Pictures/ }));
  expect(onSelect).toHaveBeenCalledWith(0, "pics");
  fireEvent.click(screen.getByRole("menuitem", { name: "Rename pics" }));
  expect(rename).toHaveBeenCalledWith(0, "pics");
  fireEvent.contextMenu(within(column(0)).getByRole("option", { name: /^Pictures/ }));
  expect(onSelect).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("menuitem", { name: "Rename pics" })).toBeTruthy();
});

it("keeps the system menu away from a column with no menu or outside its rows", () => {
  render(<Browser />);
  const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
  act(() => {
    column(0).dispatchEvent(event);
  });
  expect(event.defaultPrevented).toBe(true);
  expect(screen.queryByRole("menu")).toBeNull();
});

it("gives each row an id for the active descendant", () => {
  expect(columnRowDomId("b", 2, 7)).toBe("b-c2-r7");
});

function lay() {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 1000, 800));
}

function pointer(element: EventTarget, type: string, x: number, y: number, extra: MouseEventInit = {}) {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    button: 0,
    buttons: type === "pointerup" ? 0 : 1,
    ...extra,
  });
  Object.defineProperties(event, { pointerId: { value: 1 }, isPrimary: { value: true } });
  act(() => {
    element.dispatchEvent(event);
  });
}

function under(element: () => Element) {
  document.elementsFromPoint = () => [element()];
}

it("drops rows dragged onto a folder, and copies with ⌥", () => {
  lay();
  const onDrop = vi.fn();
  render(<Browser drag={{ onDrop }} start={[["docs"], ["spec"]]} />);
  const spec = within(column(1)).getByRole("option", { name: "spec.md" });
  under(() => within(column(0)).getByRole("option", { name: /^Pictures/ }));
  pointer(spec, "pointerdown", 10, 10);
  pointer(window, "pointermove", 60, 60);
  expect(spec.getAttribute("data-reorder-dragging")).toBe("true");
  pointer(window, "pointerup", 60, 60);
  expect(onDrop).toHaveBeenCalledExactlyOnceWith("pics", ["spec"], false);
  expect(spec.getAttribute("data-reorder-dragging")).toBeNull();
  pointer(spec, "pointerdown", 10, 10, { altKey: true });
  pointer(window, "pointermove", 60, 60, { altKey: true });
  pointer(window, "pointerup", 60, 60, { altKey: true });
  expect(onDrop).toHaveBeenLastCalledWith("pics", ["spec"], true);
});

it("drops onto another column's background, but not back where the rows came from", () => {
  lay();
  const onDrop = vi.fn();
  render(<Browser drag={{ onDrop }} start={[["docs"], []]} />);
  const plan = within(column(1)).getByRole("option", { name: "plan.md" });
  under(() => column(0));
  pointer(plan, "pointerdown", 10, 10);
  pointer(window, "pointermove", 60, 60);
  pointer(window, "pointerup", 60, 60);
  expect(onDrop).toHaveBeenCalledExactlyOnceWith("root", ["plan"], false);
  under(() => column(1));
  pointer(plan, "pointerdown", 10, 10);
  pointer(window, "pointermove", 60, 60);
  pointer(window, "pointerup", 60, 60);
  expect(onDrop).toHaveBeenCalledOnce();
});

it("refuses a folder that won't take the rows, and opens one a drag rests on", async () => {
  lay();
  let now = 0;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  const onDrop = vi.fn();
  const onDwell = vi.fn();
  render(
    <Browser drag={{ onDrop, onDwell, canDrop: (id) => id !== "pics" }} start={[["docs"], ["plan"]]} />,
  );
  const plan = within(column(1)).getByRole("option", { name: "plan.md" });
  under(() => within(column(0)).getByRole("option", { name: /^Pictures/ }));
  pointer(plan, "pointerdown", 10, 10);
  pointer(window, "pointermove", 60, 60);
  for (const at of [140, 280, 420, 560, 600]) {
    now = at;
    await act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
  }
  expect(onDwell).toHaveBeenCalledWith("pics");
  pointer(window, "pointerup", 62, 60);
  expect(onDrop).not.toHaveBeenCalled();
  const docs = within(column(0)).getByRole("option", { name: "Docs" });
  under(() => docs);
  pointer(docs, "pointerdown", 10, 10);
  pointer(window, "pointermove", 60, 60);
  pointer(window, "pointerup", 60, 60);
  expect(onDrop).not.toHaveBeenCalled();
});

it("starts no drag from a modified press, and hands rows leaving the window to the system", () => {
  lay();
  const onDrop = vi.fn();
  const onLeave = vi.fn();
  render(<Browser drag={{ onDrop, onLeave }} start={[["docs"], ["plan"]]} />);
  const plan = within(column(1)).getByRole("option", { name: "plan.md" });
  under(() => column(0));
  pointer(plan, "pointerdown", 10, 10, { shiftKey: true });
  pointer(window, "pointermove", 60, 60);
  pointer(window, "pointerup", 60, 60);
  expect(onDrop).not.toHaveBeenCalled();
  pointer(plan, "pointerdown", 10, 10);
  pointer(window, "pointermove", 60, 60);
  pointer(window, "pointermove", -5, 60);
  expect(onLeave).toHaveBeenCalledWith(["plan"]);
  pointer(window, "pointerup", -5, 60);
  expect(onDrop).not.toHaveBeenCalled();
});

it("tells when a column's empty space is clicked, and leaves the page the keys it asks for", () => {
  const onSpace = vi.fn();
  const onOpen = vi.fn();
  const onSelect = vi.fn();
  const onPageKey = vi.fn();
  render(
    <div onKeyDown={(event) => onPageKey(event.key, event.defaultPrevented)}>
      <ColumnBrowser
        label="Columns"
        columns={[{ id: "root", rows: tree.root, selected: ["docs"] }]}
        onSelect={onSelect}
        onOpen={onOpen}
        onSpace={onSpace}
        openKeys={false}
      />
    </div>,
  );
  fireEvent.click(screen.getByText("Docs"));
  expect(onSpace).not.toHaveBeenCalled();
  fireEvent.click(column(0));
  expect(onSpace).toHaveBeenCalledWith(0);
  onSelect.mockClear();
  fireEvent.keyDown(column(0), { key: "Enter" });
  fireEvent.keyDown(column(0), { key: "ArrowUp", metaKey: true });
  expect(onOpen).not.toHaveBeenCalled();
  expect(onSelect).not.toHaveBeenCalled();
  fireEvent.keyDown(column(0), { key: "ArrowDown" });
  expect(onSelect).toHaveBeenCalledTimes(1);
  expect(onPageKey.mock.calls).toEqual([
    ["Enter", false],
    ["ArrowUp", false],
    ["ArrowDown", true],
  ]);
});
