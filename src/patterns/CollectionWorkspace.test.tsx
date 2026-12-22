import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { List, Pencil, Trash2 } from "lucide-react";
import { afterEach, expect, it, vi } from "vitest";
import { MenuItem } from "../overlays/MenuItem";
import { RenameItemDialog } from "./RenameItemDialog";
import {
  CollectionItems,
  CollectionSortMenu,
  CollectionViewToggle,
} from "./CollectionWorkspace";

const openMenu = (trigger: HTMLElement) =>
  fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false });

afterEach(cleanup);

it("opens from metadata cells while keeping actions independent and headers aligned", () => {
  const onOpen = vi.fn();
  const onAction = vi.fn();
  render(
    <CollectionItems
      items={[
        {
          id: "note",
          title: "Team note",
          icon: null,
          category: "Note",
          creator: "Sam",
          updated: "Sep 30",
          onOpen,
          menuLabel: "Note actions",
          menu: <MenuItem icon={Pencil} label="Rename" onSelect={onAction} />,
        },
      ]}
    />,
  );
  expect(screen.getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual([
    "Name",
    "Area",
    "Created by",
    "Last activity",
    "Actions",
  ]);
  const row = screen.getAllByRole("row")[1];
  expect(
    within(row)
      .getAllByRole("cell")
      .map((cell) => cell.textContent),
  ).toEqual(["Team note", "Note", "Sam", "Sep 30", ""]);
  fireEvent.click(within(row).getByText("Sam", { exact: true }));
  expect(onOpen).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "Team note" }));
  expect(onOpen).toHaveBeenCalledTimes(2);
  openMenu(screen.getByRole("button", { name: "Note actions" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "Rename" }));
  expect(onAction).toHaveBeenCalledTimes(1);
  expect(onOpen).toHaveBeenCalledTimes(2);
});

it.each(["preview", "compact"] as const)(
  "keeps %s grid metadata and full titles available, with independent item actions",
  (gridLayout) => {
    const onOpen = vi.fn();
    const onAction = vi.fn();
    const title = "A very long collaborative document title that should fade at the edge";
    render(
      <CollectionItems
        view="grid"
        gridLayout={gridLayout}
        items={[
          {
            id: "note",
            title,
            icon: <span>Note icon</span>,
            category: "Journal",
            updated: "Sep 30",
            creator: "Sam",
            onOpen,
            menuLabel: "Note actions",
            menu: <MenuItem icon={Pencil} label="Rename" onSelect={onAction} />,
          },
        ]}
      />,
    );
    const card = screen.getByRole("button", { name: title });
    expect(within(card).getByText("Sep 30")).toBeTruthy();
    expect(within(card).getByText("Created by Sam")).toBeTruthy();
    expect(within(card).getByText(title)).toBeTruthy();
    expect(document.querySelector("[title]")).toBeNull();
    openMenu(screen.getByRole("button", { name: "Note actions" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Rename" }));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
    fireEvent.click(card);
    expect(onOpen).toHaveBeenCalledTimes(1);
  },
);

it("sorts every data column, keeps unknown dates last, and cycles back to source order", () => {
  const onOpen = vi.fn();
  const rows = [
    {
      id: "a",
      title: "Zebra",
      category: "Note",
      creator: "Alex",
      updated: "Dec 31",
      updatedAt: "2025-12-31",
      icon: null,
      onOpen,
    },
    {
      id: "b",
      title: "Alpha",
      category: "Drawing",
      creator: "Zoe",
      updated: "Jan 1",
      updatedAt: "2026-01-01",
      icon: null,
      onOpen,
    },
    {
      id: "c",
      title: "Beta",
      category: "Task",
      creator: "Morgan",
      updated: "—",
      icon: null,
      onOpen,
    },
  ];
  render(<CollectionItems items={rows} />);
  const names = () =>
    screen
      .getAllByRole("row")
      .slice(1)
      .map((row) => within(row).getAllByRole("cell")[0].textContent);
  fireEvent.click(screen.getByRole("button", { name: "Name" }));
  expect(names()).toEqual(["Alpha", "Beta", "Zebra"]);
  expect(screen.getByRole("columnheader", { name: "Name" }).getAttribute("aria-sort")).toBe(
    "ascending",
  );
  fireEvent.click(screen.getByRole("button", { name: "Name" }));
  expect(names()).toEqual(["Zebra", "Beta", "Alpha"]);
  fireEvent.click(screen.getByRole("button", { name: "Name" }));
  expect(names()).toEqual(["Zebra", "Alpha", "Beta"]);
  fireEvent.click(screen.getByRole("button", { name: "Area" }));
  expect(names()).toEqual(["Alpha", "Zebra", "Beta"]);
  fireEvent.click(screen.getByRole("button", { name: "Created by" }));
  expect(names()).toEqual(["Zebra", "Beta", "Alpha"]);
  fireEvent.click(screen.getByRole("button", { name: "Last activity" }));
  expect(names()).toEqual(["Zebra", "Alpha", "Beta"]);
  fireEvent.click(screen.getByRole("button", { name: "Last activity" }));
  expect(names()).toEqual(["Alpha", "Zebra", "Beta"]);
  expect(onOpen).not.toHaveBeenCalled();
});

it("sorts incoming rows and discards header sorting when the menu ordering changes", () => {
  const item = (id: string) => ({
    id,
    title: id,
    category: "Note",
    updated: "—",
    icon: null,
    onOpen: vi.fn(),
  });
  const ui = render(<CollectionItems items={[item("Z"), item("B")]} sortResetKey="default" />);
  fireEvent.click(screen.getByRole("button", { name: "Name" }));
  ui.rerender(<CollectionItems items={[item("Z"), item("B"), item("A")]} sortResetKey="default" />);
  expect(screen.getAllByRole("row")[1].textContent).toContain("A");
  ui.rerender(<CollectionItems items={[item("Z"), item("B")]} sortResetKey="recent" />);
  expect(screen.getAllByRole("row")[1].textContent).toContain("Z");
  expect(screen.getByRole("columnheader", { name: "Name" }).getAttribute("aria-sort")).toBe("none");
  ui.rerender(<CollectionItems items={[item("Z"), item("B")]} sortResetKey="default" />);
  expect(screen.getAllByRole("row")[1].textContent).toContain("Z");
});

it.each(["list", "grid"] as const)(
  "gives each %s item one menu, from its ⋯ and from a right-click",
  (view) => {
    const onOpen = vi.fn();
    const onRename = vi.fn();
    const onMenuOpen = vi.fn();
    render(
      <CollectionItems
        view={view}
        items={[
          {
            id: "note",
            title: "Team note",
            category: "Note",
            updated: "Sep 30",
            onOpen,
            onMenuOpen,
            menuLabel: "Note actions",
            menu: (
              <>
                <MenuItem icon={Pencil} label="Rename" onSelect={onRename} />
                <MenuItem icon={Trash2} label="Delete" danger />
              </>
            ),
          },
        ]}
      />,
    );
    const more = screen.getByRole("button", { name: "Note actions" });
    openMenu(more);
    expect(screen.getByRole("menu", { name: "Note actions" })).toBeTruthy();
    expect(onMenuOpen).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("menuitem", { name: "Rename" }));
    expect(onRename).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
    fireEvent.contextMenu(screen.getByRole("button", { name: "Team note" }));
    expect(screen.getByRole("menuitem", { name: "Delete" })).toBeTruthy();
    expect(onOpen).not.toHaveBeenCalled();
  },
);

it("draws list rows text first, with no icon tile and no native titles", () => {
  render(
    <CollectionItems
      items={[
        {
          id: "note",
          title: "Team note",
          icon: <svg data-testid="glyph" />,
          category: "Note",
          creator: "Sam",
          creatorDescription: "Added by Sam",
          updated: "Sep 30",
          onOpen: vi.fn(),
          metadata: { Size: "10 KB" },
        },
      ]}
      fields={["Size"]}
    />,
  );
  const row = screen.getAllByRole("row")[1];
  expect(within(row).queryByTestId("glyph")).toBeNull();
  expect(within(row).getAllByRole("cell")[0].textContent).toBe("Team note");
  expect(document.querySelector("[title]")).toBeNull();
});

it("starts list rows with the item's icon tile in its tone when asked", () => {
  render(
    <CollectionItems
      listIcons
      items={[
        {
          id: "note",
          title: "Team note",
          icon: <svg data-testid="glyph" />,
          tone: "blue",
          category: "Note",
          updated: "Sep 30",
          onOpen: vi.fn(),
        },
      ]}
    />,
  );
  const row = screen.getAllByRole("row")[1];
  const tile = within(row).getByTestId("glyph").parentElement!;
  expect(tile.dataset.slot).toBe("collection-row-icon");
  expect(tile.className).toContain("text-tone-blue");
  expect(within(row).getByRole("button", { name: "Team note" })).toBeTruthy();
});

it("lets compact cards take two lines for their titles", () => {
  const { container } = render(
    <CollectionItems
      view="grid"
      gridLayout="compact"
      cardTitleLines={2}
      items={[
        {
          id: "a",
          title: "A long title",
          icon: <svg />,
          category: "Note",
          updated: "Sep 30",
          onOpen: vi.fn(),
        },
      ]}
    />,
  );
  expect(container.querySelector(".fade-end-2, [class*='max-h-[2lh]']")).toBeTruthy();
});

it("chooses grid or list as bare pressed icons and keeps the board a separate button", () => {
  const onChange = vi.fn();
  const onBoardView = vi.fn();
  render(<CollectionViewToggle value="list" onChange={onChange} onBoardView={onBoardView} />);
  const group = screen.getByRole("group", { name: "View layout" });
  expect(
    within(group).getByRole("button", { name: "List view" }).getAttribute("aria-pressed"),
  ).toBe("true");
  expect(
    within(group).getByRole("button", { name: "Grid view" }).getAttribute("aria-pressed"),
  ).toBe("false");
  expect(within(group).getByRole("button", { name: "List view" }).dataset.variant).toBe("quiet");
  fireEvent.click(within(group).getByRole("button", { name: "Grid view" }));
  expect(onChange).toHaveBeenCalledWith("grid");
  fireEvent.click(screen.getByRole("button", { name: "Board view" }));
  expect(onBoardView).toHaveBeenCalledTimes(1);
});

it("sorts from one icon whose tooltip names the order in use", () => {
  render(
    <CollectionSortMenu
      value="title"
      options={[
        { value: "recent", label: "Most recent", icon: List },
        { value: "title", label: "Title", icon: List },
      ]}
      onChange={() => {}}
    />,
  );
  const trigger = screen.getByRole("button", { name: "Sort: Title" });
  expect(trigger.textContent).toBe("");
});

it("shows a failed rename under the name field and keeps the dialog open", async () => {
  const onClose = vi.fn();
  render(
    <RenameItemDialog
      title="Rename drawing"
      initialName="Sketch"
      onConfirm={() => Promise.reject(new Error("You no longer have permission."))}
      onClose={onClose}
    />,
  );
  const field = screen.getByRole("textbox", { name: "Name" });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(screen.getByText("You no longer have permission.")).toBeTruthy());
  expect(field.getAttribute("aria-invalid")).toBe("true");
  expect(onClose).not.toHaveBeenCalled();
});
