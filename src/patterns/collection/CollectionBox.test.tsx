import { act, cleanup, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { CollectionItems } from "./CollectionItems";
import type { CollectionItem } from "./collection_item_types";

/** A list's header and rows, a grid's tiles and the scroller around them, in pixels. */
const row = 36;
const tile = 150;
const width = 400;
let height = 300;
const originalElementsFromPoint = document.elementsFromPoint;

beforeAll(() => {
  Element.prototype.setPointerCapture ??= () => undefined;
  Element.prototype.releasePointerCapture ??= () => undefined;
  Element.prototype.hasPointerCapture ??= () => false;
});

const scroller = () => screen.getByTestId("scroller");

beforeEach(() => {
  height = 300;
  document.documentElement.style.setProperty("--spacing", "4.5px");
  vi.spyOn(Element.prototype, "clientHeight", "get").mockImplementation(() => height);
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(() => height);
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(10_000_000);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLElement,
  ) {
    if (this.dataset.testid === "scroller") return new DOMRect(0, 0, width, height);
    const top = -(document.querySelector("[data-testid=scroller]")?.scrollTop ?? 0);
    const at = Number(this.getAttribute("aria-rowindex"));
    if (this.tagName === "TBODY") return new DOMRect(0, top + row, width, 1000);
    if (this.hasAttribute("data-collection-row"))
      return new DOMRect(0, top + row + (at - 2) * row, width, row);
    if (this.hasAttribute("data-collection-item"))
      return new DOMRect(0, top + Math.floor((at - 1) / 3) * tile, width / 3, tile);
    return new DOMRect(0, top, width, 1000);
  });
});

afterEach(async () => {
  cleanup();
  document.documentElement.style.removeProperty("--spacing");
  vi.restoreAllMocks();
  document.elementsFromPoint = originalElementsFromPoint;
  await new Promise((resolve) => setTimeout(resolve, 0));
});

const frame = () =>
  act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));

function item(id: string, extra: Partial<CollectionItem> = {}): CollectionItem {
  return {
    id,
    title: id,
    category: "File",
    updated: "Today",
    onOpen: () => {},
    selectable: true,
    ...extra,
  };
}

const letters = (count: number) =>
  Array.from({ length: count }, (_, index) => item(String.fromCharCode(97 + index)));

function draw(props: Partial<ComponentProps<typeof CollectionItems>>) {
  const onBoxSelect = vi.fn();
  render(
    <div data-testid="scroller" style={{ overflowY: "auto" }}>
      <CollectionItems items={letters(5)} idBase="box" onBoxSelect={onBoxSelect} {...props} />
    </div>,
  );
  return onBoxSelect;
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

/** The room around the rows or tiles. */
const space = () => screen.getByRole("grid").parentElement!;
const picked = () =>
  screen
    .getAllByRole("row")
    .filter((each) => each.getAttribute("aria-selected") === "true")
    .map((each) => each.querySelector("button")!.getAttribute("aria-label"));

it("picks the rows a box touches, as it moves, and says so once it is let go", () => {
  const onBoxSelect = draw({ selectedIds: ["a"] });
  pointer(space(), "pointerdown", 200, 250);
  pointer(window, "pointermove", 199, 249);
  expect(document.querySelector("[data-slot=collection-box]")).toBeNull();
  pointer(window, "pointermove", 100, 154);
  const box = document.querySelector<HTMLElement>("[data-slot=collection-box]")!;
  expect([box.style.left, box.style.top, box.style.width, box.style.height]).toEqual([
    "100px",
    "154px",
    "100px",
    "96px",
  ]);
  expect(picked()).toEqual(["d", "e"]);
  expect(onBoxSelect).not.toHaveBeenCalled();
  pointer(window, "pointerup", 100, 154);
  // The one nearest the pointer comes last.
  expect(onBoxSelect).toHaveBeenCalledExactlyOnceWith(["e", "d"]);
  expect(document.querySelector("[data-slot=collection-box]")).toBeNull();
});

it.each([
  ["adds to the selection with Shift", { shiftKey: true }, ["a", "e"], ["a", "e", "d"]],
  ["switches each item with Command", { metaKey: true }, ["a", "e"], ["a", "d"]],
  [
    "ends on the picked item nearest the box when it only takes items away",
    { metaKey: true },
    ["c", "a", "d", "e"],
    ["a", "c"],
  ],
])("%s", (_name, keys, selectedIds, result) => {
  const onBoxSelect = draw({ selectedIds });
  pointer(space(), "pointerdown", 200, 250, keys);
  pointer(window, "pointermove", 100, 154, keys);
  expect(picked()).toEqual([...result].sort());
  pointer(window, "pointerup", 100, 154, keys);
  expect(onBoxSelect).toHaveBeenCalledExactlyOnceWith(result);
});

it("drops the box on Escape and leaves the selection as it was", () => {
  const onBoxSelect = draw({ selectedIds: ["a"] });
  const heard = vi.fn();
  document.addEventListener("keydown", heard);
  pointer(space(), "pointerdown", 200, 250);
  pointer(window, "pointermove", 100, 154);
  act(() => {
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  });
  expect(picked()).toEqual(["a"]);
  pointer(window, "pointermove", 100, 60);
  pointer(window, "pointerup", 100, 60);
  document.removeEventListener("keydown", heard);
  expect(heard).not.toHaveBeenCalled();
  expect(onBoxSelect).not.toHaveBeenCalled();
});

it("clears the selection on a press on empty space, not on a row's edge", () => {
  const onBoxSelect = draw({ selectedIds: ["a"] });
  const gutter = document.querySelector("td[data-gutter]")!;
  pointer(gutter, "pointerdown", 2, 50);
  pointer(window, "pointerup", 2, 50);
  expect(onBoxSelect).not.toHaveBeenCalled();
  pointer(space(), "pointerdown", 200, 250);
  pointer(window, "pointerup", 200, 250);
  expect(onBoxSelect).toHaveBeenCalledExactlyOnceWith([]);
});

it("drags an item and draws a box from a row's edge", () => {
  document.elementsFromPoint = () => [];
  const onBoxSelect = draw({ drag: { onDrop: vi.fn() } });
  const button = screen.getByRole("button", { name: "a" });
  pointer(button, "pointerdown", 50, 50);
  pointer(window, "pointermove", 100, 154);
  expect(document.querySelector("[data-slot=collection-box]")).toBeNull();
  expect(document.querySelector(".pointer-reorder-preview")).not.toBeNull();
  pointer(window, "pointerup", 100, 154);
  pointer(document.querySelector("td[data-gutter]")!, "pointerdown", 2, 50);
  pointer(window, "pointermove", 100, 100);
  expect(document.querySelector(".pointer-reorder-preview")).toBeNull();
  pointer(window, "pointerup", 100, 100);
  expect(onBoxSelect).toHaveBeenCalledExactlyOnceWith(["a", "b"]);
});

it("scrolls at the edge and picks rows that aren't drawn", async () => {
  const items = Array.from({ length: 100_000 }, (_, index) => item(`row-${index}`));
  const onBoxSelect = draw({ items });
  await frame();
  pointer(space(), "pointerdown", 200, 100);
  pointer(window, "pointermove", 200, 290);
  await frame();
  expect(scroller().scrollTop).toBeGreaterThan(0);
  scroller().scrollTop = 360_000;
  pointer(window, "pointermove", 200, 250);
  await frame();
  expect(screen.getAllByRole("row").length).toBeLessThan(200);
  scroller().scrollTop = 360_000;
  pointer(window, "pointerup", 200, 250);
  const ids = onBoxSelect.mock.calls[0][0] as string[];
  expect(ids[0]).toBe("row-1");
  expect(ids.at(-1)).toBe("row-10005");
  expect(ids).toHaveLength(10_005);
});

it("picks the grid's tiles a box touches, and only those that can be picked", () => {
  height = 600;
  const items = letters(9).map((each) =>
    each.id === "i" ? { ...each, selectable: false } : each,
  );
  const onBoxSelect = draw({ items, view: "grid", gridLayout: "icons" });
  pointer(space(), "pointerdown", 390, 440);
  pointer(window, "pointermove", 150, 160);
  expect(picked()).toEqual(["e", "f", "h"]);
  pointer(window, "pointerup", 150, 160);
  expect(onBoxSelect).toHaveBeenCalledExactlyOnceWith(["h", "f", "e"]);
});

it("draws no box unless the caller asks for it", () => {
  draw({ onBoxSelect: undefined });
  pointer(space(), "pointerdown", 200, 250);
  pointer(window, "pointermove", 100, 154);
  expect(document.querySelector("[data-slot=collection-box]")).toBeNull();
  pointer(window, "pointerup", 100, 154);
});
