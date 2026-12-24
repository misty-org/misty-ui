import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryTree, type MemoryTreeNode } from "../src";

afterEach(cleanup);

function sampleRoot(): MemoryTreeNode {
  return {
    id: "space-eng",
    name: "Engineering",
    kind: "space",
    children: [
      {
        id: "you",
        name: "You",
        kind: "branch",
        children: [
          {
            id: "folder-arch",
            name: "Architecture",
            kind: "folder",
            children: [
              {
                id: "file-sync",
                name: "Sync protocol",
                kind: "file",
                visibility: "public",
                detail: "Updated 2h ago",
              },
              {
                id: "file-private",
                name: "Local notes",
                kind: "file",
                visibility: "private",
              },
              {
                id: "file-outside",
                name: "Partner spec",
                kind: "file",
                visibility: "private",
                provenance: "outside",
              },
              {
                id: "file-extra-1",
                name: "Storage layout",
                kind: "file",
                visibility: "public",
              },
              {
                id: "file-extra-2",
                name: "Index strategy",
                kind: "file",
                visibility: "private",
              },
            ],
          },
        ],
      },
      {
        id: "teammates",
        name: "Teammates",
        kind: "branch",
        readOnly: true,
        children: [
          {
            id: "folder-maya",
            name: "Maya",
            kind: "folder",
            readOnly: true,
            children: [
              {
                id: "file-maya-1",
                name: "Release checklist",
                kind: "file",
                visibility: "public",
                readOnly: true,
              },
            ],
          },
        ],
      },
    ],
  };
}

describe("MemoryTree", () => {
  it("renders visibility markers, read-only badges, provenance badges, and arbitrary child counts", () => {
    const onSelect = vi.fn();
    render(
      <MemoryTree
        root={sampleRoot()}
        selectedId="file-sync"
        highlightedId="file-outside"
        onSelect={onSelect}
      />,
    );

    // Zoom directly into Architecture to inspect all 5 children.
    fireEvent.click(screen.getByRole("button", { name: "Zoom into Architecture" }));

    expect(screen.getByText("Sync protocol")).toBeTruthy();
    expect(screen.getByText("Local notes")).toBeTruthy();
    expect(screen.getByText("Partner spec")).toBeTruthy();
    expect(screen.getByText("Storage layout")).toBeTruthy();
    expect(screen.getByText("Index strategy")).toBeTruthy();

    // Public dot uses text-tone-green and Public badge; private dot uses muted ○.
    const publicDots = screen.getAllByLabelText("Public");
    expect(publicDots.length).toBe(2);
    expect(publicDots[0].className).toContain("text-tone-green");
    expect(publicDots[0].textContent).toBe("●");

    const privateDots = screen.getAllByLabelText("Private");
    expect(privateDots.length).toBe(3);
    expect(privateDots[0].textContent).toBe("○");

    // Provenance needs-check badge.
    expect(screen.getByText("From outside")).toBeTruthy();

    // Selected and search-jump highlighted state.
    const selectedItem = document.querySelector('[data-node-id="file-sync"]');
    expect(selectedItem?.getAttribute("aria-selected")).toBe("true");
    const highlightedItem = document.querySelector('[data-node-id="file-outside"]');
    expect(highlightedItem?.getAttribute("data-highlighted")).toBe("true");

    // Clicking a file calls onSelect.
    fireEvent.click(screen.getByText("Local notes"));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "file-private" }));
  });

  it("supports zooming into nested nodes and backing out through breadcrumbs and Back button", () => {
    const onZoomChange = vi.fn();
    render(<MemoryTree root={sampleRoot()} onZoomChange={onZoomChange} />);

    // Zoom into Teammates -> Maya.
    fireEvent.click(screen.getByRole("button", { name: "Zoom into Teammates" }));
    expect(onZoomChange).toHaveBeenLastCalledWith("teammates");
    expect(screen.getByText("Maya")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Zoom into Maya" }));
    expect(onZoomChange).toHaveBeenLastCalledWith("folder-maya");
    expect(screen.getByText("Release checklist")).toBeTruthy();
    expect(screen.getByText("Read-only")).toBeTruthy();

    // Breadcrumb trail contains Engineering -> Teammates -> Maya.
    const zoomBar = screen.getByRole("group", { name: "Memory zoom trail" });
    expect(within(zoomBar).getByRole("button", { name: "Engineering" })).toBeTruthy();
    expect(within(zoomBar).getByRole("button", { name: "Teammates" })).toBeTruthy();
    expect(within(zoomBar).getByText("Maya")).toBeTruthy();

    // Back button steps up one level to Teammates.
    fireEvent.click(screen.getByRole("button", { name: "Back to Teammates" }));
    expect(onZoomChange).toHaveBeenLastCalledWith("teammates");

    // Clicking root breadcrumb returns to Engineering.
    fireEvent.click(within(zoomBar).getByRole("button", { name: "Engineering" }));
    expect(onZoomChange).toHaveBeenLastCalledWith("space-eng");
    expect(screen.getByText("You")).toBeTruthy();
    expect(screen.getByText("Teammates")).toBeTruthy();
  });

  it("supports search jump to highlight and open a deep file", () => {
    const onSelect = vi.fn();
    render(<MemoryTree root={sampleRoot()} searchable onSelect={onSelect} />);

    const search = screen.getByRole("searchbox", { name: "Jump to memory" });
    fireEvent.change(search, { target: { value: "Release checklist" } });

    const hitButton = screen.getByRole("button", { name: "Release checklist" });
    fireEvent.click(hitButton);

    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "file-maya-1" }));
    const highlighted = document.querySelector('[data-node-id="file-maya-1"]');
    expect(highlighted?.getAttribute("data-highlighted")).toBe("true");
  });
});
