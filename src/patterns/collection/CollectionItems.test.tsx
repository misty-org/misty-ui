import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import * as React from "react";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { MenuItem } from "../../overlays/MenuItem";
import { CollectionItems } from "./CollectionItems";
import { useCollectionDropPlaces } from "./collection_drag";
import { collectionItemDomId, type CollectionItem } from "./collection_item_types";

const originalElementsFromPoint = document.elementsFromPoint;

beforeAll(() => {
  Element.prototype.setPointerCapture ??= () => undefined;
  Element.prototype.releasePointerCapture ??= () => undefined;
  Element.prototype.hasPointerCapture ??= () => false;
});

afterEach(async () => {
  cleanup();
  document.documentElement.style.removeProperty("--spacing");
  vi.restoreAllMocks();
  document.elementsFromPoint = originalElementsFromPoint;
  localStorage.clear();
  await new Promise((resolve) => setTimeout(resolve, 0));
});

const frame = () => act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));

function item(id: string, extra: Partial<CollectionItem> = {}): CollectionItem {
  return { id, title: id, category: "File", updated: "Today", onOpen: () => {}, ...extra };
}

const names = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).queryAllByRole("cell")[0]?.textContent)
    .filter(Boolean);

it("draws a file manager's icon view, opening tiles or handing selectable ones to onSelect", () => {
  const open = vi.fn();
  const onSelect = vi.fn();
  const rename = vi.fn();
  render(
    <CollectionItems
      view="grid"
      gridLayout="icons"
      zoom={2}
      selectedIds={["b"]}
      onSelect={onSelect}
      items={[
        item("a", { icon: <span>doc-icon</span>, onOpen: open, marks: <span>tags</span> }),
        item("b", { preview: <img alt="" src="b.png" />, selectable: true, menu: <MenuItem label="Rename" onSelect={rename} /> }),
      ]}
    />,
  );
  const a = screen.getByRole("button", { name: "a" });
  expect(a.textContent).toContain("doc-icon");
  expect(a.textContent).toContain("tags");
  fireEvent.click(a);
  expect(open).toHaveBeenCalledOnce();
  const b = screen.getByRole("button", { name: "b" });
  expect(b.closest("[data-selected]")).toBeTruthy();
  fireEvent.click(b, { metaKey: true });
  expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ metaKey: true }), "b", expect.any(Function));
  fireEvent.pointerDown(screen.getByRole("button", { name: "Actions for b" }), { button: 0, ctrlKey: false });
  fireEvent.click(screen.getByRole("menuitem", { name: "Rename" }));
  expect(rename).toHaveBeenCalledOnce();
});

it("shows the frame under the pointer as it moves across a tile", () => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 100, 100));
  render(
    <CollectionItems
      view="grid"
      gridLayout="icons"
      zoom={0}
      items={[item("clip", { icon: <span>video</span>, frames: ["f0.jpg", "f1.jpg"] })]}
    />,
  );
  const picture = screen.getByRole("button", { name: "clip" }).querySelector('[aria-hidden="true"]')!;
  fireEvent.pointerMove(picture, { clientX: 80 });
  expect(picture.querySelector("img")?.getAttribute("src")).toBe("f1.jpg");
  fireEvent.pointerMove(picture, { clientX: 5 });
  expect(picture.querySelector("img")?.getAttribute("src")).toBe("f0.jpg");
  fireEvent.pointerLeave(picture);
  expect(picture.querySelector("img")).toBeNull();
  expect(picture.textContent).toBe("video");
});

it("keeps Library tracks stable and reports the new row capacity on the panel toggle", async () => {
  let width = 1100;
  let resized = () => {};
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(tell: () => void) {
        resized = tell;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  const resize = async (next: number) => {
    width = next;
    resized();
    await frame();
  };
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    () => new DOMRect(0, 0, width, 600),
  );
  const onShownOrder = vi.fn();
  const grid = () => (
    <CollectionItems
      view="grid"
      gridLayout="stage"
      items={[item("x"), item("y"), item("z")]}
      onShownOrder={onShownOrder}
    />
  );
  const { container } = render(grid());
  const tracks = () => container.querySelector<HTMLElement>("[style*=grid-template-columns]")?.style.gridTemplateColumns;
  const initial = tracks();
  expect(initial).toContain("auto-fill");
  await resize(690);
  expect(tracks()).toBe(initial);
  await resize(1100);
  expect(tracks()).toBe(initial);
  expect(onShownOrder.mock.calls.map(([, columns]) => columns)).toEqual([5, 3, 5]);
  vi.unstubAllGlobals();
});

it("tells the order drawn and how many tiles sit in a row", async () => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 1000, 600));
  const onShownOrder = vi.fn();
  render(
    <CollectionItems
      view="grid"
      gridLayout="icons"
      onShownOrder={onShownOrder}
      items={[item("x"), item("y"), item("z")]}
    />,
  );
  await frame();
  expect(onShownOrder).toHaveBeenLastCalledWith(["x", "y", "z"], 8);
});

it("puts grid items under the heading of their group", () => {
  render(
    <CollectionItems
      view="grid"
      gridLayout="icons"
      ordered
      items={[
        item("p1", { group: "November 2026" }),
        item("p2", { group: "November 2026" }),
        item("p3", { group: "October 2026" }),
        item("p4"),
      ]}
    />,
  );
  const november = screen.getByRole("region", { name: "November 2026" });
  expect(within(november).getAllByRole("button").map((tile) => tile.getAttribute("aria-label"))).toEqual(["p1", "p2"]);
  expect(within(screen.getByRole("region", { name: "October 2026" })).getByRole("button", { name: "p3" })).toBeTruthy();
  expect(screen.getByRole("heading", { name: /November 2026/ })).toBeTruthy();
});

it("draws list rows with their icon inline, a search snippet and marks", () => {
  const onSelect = vi.fn();
  render(
    <CollectionItems
      listIcons="inline"
      onSelect={onSelect}
      items={[
        item("Report", {
          icon: <span>report-icon</span>,
          snippet: "the words found",
          snippetAt: "1:23",
          marks: <span>red-tag</span>,
          marker: <span>marker</span>,
          selectable: true,
        }),
        item("Plain", { snippet: "only words" }),
      ]}
    />,
  );
  const report = screen.getByRole("button", { name: "Report" });
  expect(report.textContent).toContain("report-icon");
  expect(report.textContent).toContain("1:23 the words found");
  expect(report.textContent).toContain("red-tag");
  expect(report.textContent).toContain("marker");
  expect(screen.getByRole("button", { name: "Plain" }).textContent).toContain("only words");
  fireEvent.click(report);
  expect(onSelect).toHaveBeenCalledWith(expect.anything(), "Report", expect.any(Function));
});

it("draws list rows starting with a framed icon when asked", () => {
  render(<CollectionItems listIcons items={[item("Song", { icon: <span>note</span>, tone: "violet" })]} />);
  expect(screen.getByRole("button", { name: "Song" }).querySelector('[data-slot="collection-row-icon"]')?.textContent).toBe(
    "note",
  );
});

it("adds metadata columns, sorts them by their sort values, and can leave the last activity out", () => {
  render(
    <CollectionItems
      fields={["Size"]}
      showLastActivity={false}
      items={[
        item("big", { metadata: { Size: "2 MB" }, sortValues: { Size: 2000 } }),
        item("small", { metadata: { Size: "1 KB" }, sortValues: { Size: 1 } }),
        item("none"),
      ]}
    />,
  );
  expect(screen.getAllByRole("columnheader").map((cell) => cell.getAttribute("aria-label"))).toEqual(["Name", "Area", "Size"]);
  expect(screen.getByText("—")).toBeTruthy();
  fireEvent.click(within(screen.getByRole("columnheader", { name: "Size" })).getByRole("button"));
  expect(names()).toEqual(["small", "big", "none"]);
});

it("lets the caller hold the sort, and draws already-ordered items as given", () => {
  const onSortChange = vi.fn();
  const { rerender } = render(
    <CollectionItems
      sort={{ key: "name", descending: false }}
      onSortChange={onSortChange}
      items={[item("b"), item("a")]}
    />,
  );
  expect(names()).toEqual(["a", "b"]);
  fireEvent.click(within(screen.getByRole("columnheader", { name: "Name" })).getByRole("button"));
  expect(onSortChange).toHaveBeenCalledWith({ key: "name", descending: true });
  rerender(
    <CollectionItems
      ordered
      sort={{ key: "name", descending: true }}
      onSortChange={onSortChange}
      items={[item("b"), item("a")]}
    />,
  );
  expect(names()).toEqual(["b", "a"]);
  expect(screen.getByRole("columnheader", { name: "Name" }).getAttribute("aria-sort")).toBe("descending");
  fireEvent.click(within(screen.getByRole("columnheader", { name: "Name" })).getByRole("button"));
  expect(onSortChange).toHaveBeenLastCalledWith(null);
});

it("drops a header sort when the page changes what it lists", () => {
  const { rerender } = render(<CollectionItems sortResetKey="one" items={[item("b"), item("a")]} />);
  fireEvent.click(within(screen.getByRole("columnheader", { name: "Name" })).getByRole("button"));
  expect(names()).toEqual(["a", "b"]);
  rerender(<CollectionItems sortResetKey="two" items={[item("b"), item("a")]} />);
  expect(names()).toEqual(["b", "a"]);
  expect(screen.getByRole("columnheader", { name: "Name" }).getAttribute("aria-sort")).toBe("none");
});

it("remembers the sort and the column widths under its key", () => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 200, 36));
  const { unmount } = render(<CollectionItems remember="files-test" items={[item("b"), item("a")]} />);
  fireEvent.click(within(screen.getByRole("columnheader", { name: "Name" })).getByRole("button"));
  fireEvent.keyDown(screen.getByRole("separator", { name: "Resize Name" }), { key: "ArrowRight" });
  unmount();
  render(<CollectionItems remember="files-test" items={[item("b"), item("a")]} />);
  expect(names()).toEqual(["a", "b"]);
  expect(document.querySelector("colgroup")).toBeTruthy();
});

it("sizes columns from their seams with the arrow keys, a drag, and a double-click to fit", async () => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 200, 36));
  render(<CollectionItems stickyActions items={[item("a", { menu: <MenuItem label="Open" /> })]} />);
  const widths = () => [...document.querySelectorAll("col")].map((col) => (col as HTMLElement).style.width);
  expect(document.querySelector("colgroup")).toBeNull();
  expect(screen.getByText("Actions")).toBeTruthy();
  const seam = screen.getByRole("separator", { name: "Resize Name" });
  fireEvent.keyDown(seam, { key: "Enter" });
  expect(document.querySelector("colgroup")).toBeNull();
  fireEvent.keyDown(seam, { key: "ArrowRight" });
  expect(widths()).toContain("209px");
  fireEvent.keyDown(screen.getByRole("separator", { name: "Resize Area" }), { key: "ArrowLeft" });
  expect(widths()).toContain("191px");
  fireEvent.doubleClick(seam);
  expect(document.querySelector("colgroup")).toBeNull();
  fireEvent.pointerEnter(seam);
  fireEvent.pointerDown(seam, { button: 0, clientX: 100, pointerId: 1 });
  expect(document.body.style.cursor).toBe("col-resize");
  fireEvent.pointerMove(seam, { clientX: 2000, pointerId: 1 });
  await frame();
  expect(widths()).toContain("1200px");
  fireEvent.pointerMove(seam, { clientX: 150, pointerId: 1 });
  fireEvent.pointerUp(seam, { clientX: 150, pointerId: 1 });
  expect(widths()).toContain("250px");
  expect(document.body.style.cursor).toBe("");
  fireEvent.pointerLeave(seam);
  fireEvent.pointerDown(seam, { button: 2, clientX: 100 });
  fireEvent.focus(seam);
  fireEvent.blur(seam);
  fireEvent.click(seam);
  expect(widths()).toContain("250px");
});

it("opens a row from its other cells but not from its controls", () => {
  const open = vi.fn();
  render(
    <CollectionItems
      items={[item("a", { onOpen: open, menu: <MenuItem label="Rename" />, creator: "" })]}
    />,
  );
  const row = screen.getAllByRole("row")[1];
  fireEvent.click(within(row).getByText("File"));
  expect(open).toHaveBeenCalledOnce();
  expect(within(row).getByText("Unknown")).toBeTruthy();
  fireEvent.click(within(row).getByRole("button", { name: "Actions for a" }));
  expect(open).toHaveBeenCalledOnce();
});

it("draws only the rows in view of a long list, and scrolls to one it is asked to reveal", async () => {
  const scrollBy = vi.fn();
  vi.spyOn(window, "scrollBy").mockImplementation(scrollBy);
  const items = Array.from({ length: 300 }, (_, index) => item(`row-${index}`));
  const { rerender } = render(<CollectionItems items={items} />);
  await frame();
  const drawn = names().length;
  expect(drawn).toBeGreaterThan(0);
  expect(drawn).toBeLessThan(300);
  rerender(<CollectionItems items={items} reveal="row-250" />);
  await frame();
  expect(scrollBy).toHaveBeenCalled();
  expect(scrollBy.mock.calls[0][1]).toBeGreaterThan(0);
});

it.each([
  ["icons", 34 * 4.4],
  ["stage", 126 + 18 * 4.4],
  ["preview", 67 * 4.4],
] as const)("uses the desktop grid for unmeasured %s rows", async (layout, stride) => {
  document.documentElement.style.setProperty("--spacing", "0.275rem");
  const scrollBy = vi.spyOn(window, "scrollBy").mockImplementation(() => {});
  // One item per row. No measurable children until after the first reveal.
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 100, 0));
  const items = Array.from({ length: 300 }, (_, index) => item(String(index).padStart(3, "0")));
  render(<CollectionItems view="grid" gridLayout={layout} items={items} reveal="250" />);
  await frame();
  expect(scrollBy.mock.calls[0][1]).toBeCloseTo(251 * stride - window.innerHeight);
});

it.each([36, 32, 35.2])("follows scrolling at a %fpx row height before a second row is measured", async (height) => {
  document.documentElement.style.setProperty("--spacing", height / 8 + "px");
  let top = 0;
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    return this.tagName === "TBODY" ? new DOMRect(0, top, 800, 300 * height) : new DOMRect(0, 0, 800, height);
  });
  const items = Array.from({ length: 300 }, (_, index) => item(`row-${index}`));
  render(<CollectionItems items={items} />);
  await frame();
  expect(names()[0]).toBe("row-0");
  top = -height * 200;
  act(() => {
    window.dispatchEvent(new Event("scroll"));
  });
  await frame();
  await frame();
  expect(names()[0]).not.toBe("row-0");
  expect(names()).toContain("row-200");
});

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

function dragTo(source: Element, target: () => Element | null) {
  document.elementsFromPoint = () => {
    const found = target();
    return found ? [found] : [];
  };
  pointer(source, "pointerdown", 10, 10);
  pointer(window, "pointermove", 60, 60);
  pointer(window, "pointerup", 60, 60);
}

it("drops dragged items on a folder or the open folder, carrying the picked items together", () => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 1000, 800));
  const onDrop = vi.fn();
  render(
    <div data-testid="outside">
      <CollectionItems
        selectedIds={["a", "b"]}
        drag={{ onDrop, where: "home" }}
        items={[item("a"), item("b"), item("c"), item("folder", { dropTarget: true })]}
      />
    </div>,
  );
  const rowOf = (name: string) => screen.getByRole("button", { name }).closest("tr")!;
  dragTo(rowOf("a"), () => rowOf("folder"));
  expect(onDrop).toHaveBeenLastCalledWith("folder", ["a", "b"], false);
  expect(document.querySelector(".pointer-reorder-preview")).toBeNull();
  dragTo(rowOf("c"), () => rowOf("c"));
  expect(onDrop).toHaveBeenCalledTimes(1);
  dragTo(rowOf("c"), () => rowOf("c"));
  pointer(rowOf("c"), "pointerdown", 10, 10, { altKey: true });
  pointer(window, "pointermove", 60, 60, { altKey: true });
  pointer(window, "pointerup", 60, 60, { altKey: true });
  expect(onDrop).toHaveBeenLastCalledWith(null, ["c"], true);
});

it("asks whether the open folder takes the items, wherever they came from", () => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 1000, 800));
  const onDrop = vi.fn();
  const canDropHere = vi.fn((ids: ReadonlyArray<string>) => !ids.includes("kept"));
  render(
    <>
      <CollectionItems drag={{ onDrop: vi.fn(), where: "found" }} items={[item("a"), item("kept")]} />
      <CollectionItems drag={{ onDrop, where: "home", canDropHere }} items={[item("there")]} />
    </>,
  );
  const rowOf = (name: string) => screen.getByRole("button", { name }).closest("tr")!;
  dragTo(rowOf("kept"), () => rowOf("there"));
  expect(canDropHere).toHaveBeenLastCalledWith(["kept"], false);
  expect(onDrop).not.toHaveBeenCalled();
  dragTo(rowOf("a"), () => rowOf("there"));
  expect(onDrop).toHaveBeenLastCalledWith(null, ["a"], false);
});

it("drops grid cards dragged onto a folder card", () => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 1000, 800));
  const onDrop = vi.fn();
  render(
    <CollectionItems
      view="grid"
      gridLayout="icons"
      drag={{ onDrop }}
      items={[item("pic"), item("album", { dropTarget: true })]}
    />,
  );
  const tile = (name: string) => screen.getByRole("button", { name }).parentElement!;
  dragTo(tile("pic"), () => tile("album"));
  expect(onDrop).toHaveBeenCalledWith("album", ["pic"], false);
});

function Places({
  onDrop,
  canDrop,
  onDwell,
}: {
  onDrop: (place: string, ids: ReadonlyArray<string>, copy: boolean) => void;
  canDrop?: (place: string) => boolean;
  onDwell?: (place: string) => void;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  useCollectionDropPlaces(ref, { onDrop, canDrop, onDwell });
  return (
    <div ref={ref}>
      <div data-collection-place="trash">Trash</div>
      <div data-collection-place="locked">Locked</div>
      <span>Nowhere</span>
    </div>
  );
}

it("lets places outside a collection take its dragged items", async () => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 1000, 800));
  let now = 0;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  const onDrop = vi.fn();
  const onPlace = vi.fn();
  const onDwell = vi.fn();
  render(
    <>
      <CollectionItems drag={{ onDrop }} items={[item("a"), item("b")]} />
      <Places onDrop={onPlace} canDrop={(place) => place !== "locked"} onDwell={onDwell} />
    </>,
  );
  const row = screen.getByRole("button", { name: "a" }).closest("tr")!;
  dragTo(row, () => screen.getByText("Trash"));
  expect(onPlace).toHaveBeenCalledExactlyOnceWith("trash", ["a"], false);
  dragTo(row, () => screen.getByText("Locked"));
  dragTo(row, () => screen.getByText("Nowhere"));
  dragTo(row, () => null);
  expect(onPlace).toHaveBeenCalledOnce();
  document.elementsFromPoint = () => [screen.getByText("Trash")];
  pointer(row, "pointerdown", 10, 10);
  pointer(window, "pointermove", 60, 60);
  for (const at of [140, 280, 420, 560, 600]) {
    now = at;
    await frame();
  }
  expect(onDwell).toHaveBeenCalledWith("trash");
  act(() => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  });
  pointer(window, "pointerup", 60, 60);
  expect(onPlace).toHaveBeenCalledOnce();
});

it.each(["list", "grid"] as const)("tells a screen reader which items are picked in the %s", (view) => {
  const items = [item("/a b/one.txt", { title: "One" }), item("/a b/two.txt", { title: "Two" })];
  const { rerender } = render(
    <CollectionItems view={view} gridLayout="icons" idBase="files" selectedIds={["/a b/two.txt"]} items={items} />,
  );
  const grid = screen.getByRole("grid");
  expect(grid.getAttribute("aria-multiselectable")).toBe("true");
  const header = view === "list" ? 1 : 0;
  expect(grid.getAttribute("aria-rowcount")).toBe(String(2 + header));
  const rows = items.map((each) => document.getElementById(collectionItemDomId("files", each.id))!);
  expect(rows.map((row) => row.getAttribute("aria-selected"))).toEqual(["false", "true"]);
  expect(rows.map((row) => row.getAttribute("aria-rowindex"))).toEqual([String(1 + header), String(2 + header)]);
  for (const row of rows) {
    expect(row.id).not.toMatch(/\s/);
    expect(within(grid).getAllByRole("row")).toContain(row);
    expect(within(row).getAllByRole(view === "list" ? "cell" : "gridcell").length).toBeGreaterThan(0);
  }
  rerender(<CollectionItems view={view} gridLayout="icons" selectedIds={["/a b/two.txt"]} items={items} />);
  expect(screen.queryByRole("grid")).toBeNull();
  expect(screen.getByRole("button", { name: "One" }).closest("[aria-selected]")).toBeNull();
});

it("gives different items different element ids", () => {
  expect(collectionItemDomId("b", "a b")).not.toBe(collectionItemDomId("b", "a-b"));
  expect(collectionItemDomId("b", "a.20.b")).not.toBe(collectionItemDomId("b", "a b"));
});
