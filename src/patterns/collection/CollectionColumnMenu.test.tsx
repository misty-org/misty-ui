import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { MenuItem } from "../../overlays/MenuItem";
import { CollectionItems } from "./CollectionItems";
import { collectionMemory } from "./collection_memory";
import type { CollectionColumn, CollectionItem } from "./collection_item_types";

beforeAll(() => {
  Element.prototype.setPointerCapture ??= () => undefined;
  Element.prototype.releasePointerCapture ??= () => undefined;
  Element.prototype.hasPointerCapture ??= () => false;
});

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
  await new Promise((resolve) => setTimeout(resolve, 0));
});

const column = (key: string, label: string, hidden?: boolean): CollectionColumn => ({
  key,
  label,
  hidden,
  render: (item) => String(item.metadata?.[label] ?? ""),
  sortValue: (item) => item.metadata?.[label],
});

const columns = [
  column("modified", "Modified"),
  column("size", "Size"),
  column("tags", "Tags", true),
  column("kind", "Kind"),
];

const items: CollectionItem[] = [
  {
    id: "a",
    title: "a",
    category: "File",
    updated: "Today",
    metadata: { Tags: "Red" },
    menu: <MenuItem label="Rename" />,
    onOpen: () => {},
  },
];

const list = () => (
  <CollectionItems items={items} columns={columns} remember="chosen" chooseColumns />
);

const headers = () =>
  screen
    .getAllByRole("columnheader")
    .map((each) => each.getAttribute("aria-label"))
    .filter((name) => name !== "Actions");

const openMenu = () =>
  fireEvent.pointerDown(screen.getByRole("button", { name: "Columns" }), {
    button: 0,
    ctrlKey: false,
  });

const header = (name: string) =>
  screen.getByRole("columnheader", { name }).querySelector("button")!;

it("shows and hides columns from the header, and keeps the choice", () => {
  const { unmount } = render(list());
  expect(headers()).toEqual(["Name", "Modified", "Size", "Kind"]);
  openMenu();
  expect(
    screen.getByRole("menuitemcheckbox", { name: "Name" }).getAttribute("aria-disabled"),
  ).toBe("true");
  fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Tags" }));
  fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Modified" }));
  expect(collectionMemory.get("chosen")?.columns).toEqual(["size", "tags", "kind"]);
  unmount();
  render(list());
  expect(headers()).toEqual(["Name", "Size", "Tags", "Kind"]);
  expect(screen.getByText("Red")).toBeTruthy();
  openMenu();
  fireEvent.click(screen.getByRole("menuitem", { name: "Reset columns" }));
  expect(headers()).toEqual(["Name", "Modified", "Size", "Kind"]);
});

it("moves a column with the keyboard and from its header's menu", () => {
  render(list());
  fireEvent.keyDown(header("Modified"), { key: "ArrowRight", altKey: true, shiftKey: true });
  expect(headers()).toEqual(["Name", "Size", "Modified", "Kind"]);
  fireEvent.keyDown(header("Size"), { key: "ArrowLeft", altKey: true, shiftKey: true });
  expect(headers()).toEqual(["Name", "Size", "Modified", "Kind"]);
  fireEvent.contextMenu(header("Kind"));
  expect(screen.getByRole("menuitem", { name: "Move right" }).getAttribute("aria-disabled")).toBe(
    "true",
  );
  fireEvent.click(screen.getByRole("menuitem", { name: "Move left" }));
  expect(headers()).toEqual(["Name", "Size", "Kind", "Modified"]);
});

it("moves a column by dragging its header, never before the name", () => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLElement,
  ) {
    const cell = this.closest("th");
    return cell
      ? new DOMRect(cell.cellIndex * 100, 0, 100, 36)
      : new DOMRect(0, 0, 1000, this.tagName === "TR" ? 36 : 800);
  });
  render(list());
  const pointer = (element: EventTarget, type: string, x: number) => {
    const event = new MouseEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX: x,
      clientY: 10,
      button: 0,
      buttons: type === "pointerup" ? 0 : 1,
    });
    Object.defineProperties(event, { pointerId: { value: 1 }, isPrimary: { value: true } });
    act(() => {
      element.dispatchEvent(event);
    });
  };
  pointer(header("Kind"), "pointerdown", 450);
  pointer(window, "pointermove", 110);
  pointer(window, "pointerup", 110);
  expect(headers()).toEqual(["Name", "Kind", "Modified", "Size"]);
});

it("keeps a hidden column's width for when it is back", () => {
  collectionMemory.set("chosen", () => ({ widths: { name: 300, kind: 200 }, columns: ["size"] }));
  render(list());
  fireEvent.keyDown(screen.getByRole("separator", { name: "Resize Size" }), { key: "ArrowRight" });
  expect(collectionMemory.get("chosen")?.widths).toMatchObject({ name: 300, kind: 200 });
});

it("offers no choice unless the caller asks for it", () => {
  render(<CollectionItems items={items} columns={columns} />);
  expect(headers()).toEqual(["Name", "Modified", "Size", "Kind"]);
  expect(screen.queryByRole("button", { name: "Columns" })).toBeNull();
});
