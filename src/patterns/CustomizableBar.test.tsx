import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CustomizableBar, type BarItem, type BarLayout } from "./CustomizableBar";

afterEach(cleanup);

const items: Record<string, BarItem> = {
  steps: { label: "Steps", node: <button type="button">Steps</button> },
  files: { label: "Files", node: <button type="button">Files</button> },
  terminal: { label: "Terminal", node: <button type="button">Terminal</button> },
  empty: { label: "Empty", node: null },
};

function bar(layout: BarLayout, extra: Partial<Parameters<typeof CustomizableBar>[0]> = {}) {
  const onChange = vi.fn();
  const onReset = vi.fn();
  render(
    <CustomizableBar label="Tools" axis="x" items={items} layout={layout} onChange={onChange} onReset={onReset} data-testid="bar" {...extra} />,
  );
  return { onChange, onReset };
}

describe("CustomizableBar", () => {
  it("shows the items in the person's order, leaving out hidden and empty ones", () => {
    bar({ order: ["terminal", "steps", "files", "empty", "gone"], hidden: ["files"] });
    const toolbar = screen.getByRole("toolbar", { name: "Tools" });
    expect(toolbar.getAttribute("aria-orientation")).toBe("horizontal");
    expect(within(toolbar).getAllByRole("button").map((button) => button.textContent)).toEqual(["Terminal", "Steps"]);
  });

  it("moves an item with ⌥⇧ and the arrows", () => {
    const { onChange } = bar({ order: ["steps", "files", "terminal"], hidden: [] });
    fireEvent.keyDown(screen.getByRole("button", { name: "Steps" }), { key: "ArrowRight", altKey: true, shiftKey: true });
    expect(onChange).toHaveBeenCalledWith({ order: ["files", "steps", "terminal"], hidden: [] });
    onChange.mockClear();
    fireEvent.keyDown(screen.getByRole("button", { name: "Steps" }), { key: "ArrowLeft", altKey: true, shiftKey: true });
    expect(onChange).not.toHaveBeenCalled();
  });

  it("shows or hides each item and resets from its right-click menu", async () => {
    const { onChange, onReset } = bar({ order: ["steps", "files", "terminal"], hidden: ["files"] });
    fireEvent.contextMenu(screen.getByRole("toolbar", { hidden: true }));
    const menu = await screen.findByRole("menu");
    const files = within(menu).getByRole("menuitemcheckbox", { name: "Files" });
    expect(files.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(files);
    expect(onChange).toHaveBeenLastCalledWith({ order: ["steps", "files", "terminal"], hidden: [] });
    fireEvent.contextMenu(screen.getByRole("toolbar", { hidden: true }));
    fireEvent.click(within(await screen.findByRole("menu")).getByRole("menuitemcheckbox", { name: "Steps" }));
    expect(onChange).toHaveBeenLastCalledWith({ order: ["steps", "files", "terminal"], hidden: ["files", "steps"] });
    fireEvent.contextMenu(screen.getByRole("toolbar", { hidden: true }));
    fireEvent.click(within(await screen.findByRole("menu")).getByRole("menuitem", { name: "Reset to default" }));
    expect(onReset).toHaveBeenCalled();
  });

  it("leaves a field's own right-click alone", () => {
    render(
      <CustomizableBar
        label="Bar"
        axis="y"
        items={{ search: { label: "Search", node: <input aria-label="Find" /> } }}
        layout={{ order: ["search"], hidden: [] }}
        onChange={vi.fn()}
        onReset={vi.fn()}
      />,
    );
    expect(screen.getByRole("toolbar").getAttribute("aria-orientation")).toBe("vertical");
    fireEvent.contextMenu(screen.getByRole("textbox", { name: "Find" }));
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("as a dock keeps hidden items' places and lists empty ones", async () => {
    bar({ order: ["steps", "files", "terminal", "empty"], hidden: ["files"] }, { arrangement: "dock" });
    const toolbar = screen.getByRole("toolbar");
    expect(toolbar.querySelectorAll("[data-reorder-item]")).toHaveLength(4);
    fireEvent.contextMenu(toolbar);
    expect(within(await screen.findByRole("menu")).getAllByRole("menuitemcheckbox")).toHaveLength(4);
  });
});
