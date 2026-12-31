import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MenuItem } from "../overlays/MenuItem";
import { TooltipProvider } from "../overlays/Tooltip";
import type { TabStripGroup } from "./TabGroup";
import { TabStrip, type TabStripTab } from "./TabStrip";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const groups: TabStripGroup[] = [
  { id: "work", label: "Work", color: "blue" },
  { id: "fold", label: "", color: "red", collapsed: true },
];

const tabs: TabStripTab[] = [
  { id: "a", label: "a.ts", closeLabel: "Close a.ts", group: "work" },
  { id: "b", label: "b.ts", closeLabel: "Close b.ts", group: "work" },
  { id: "c", label: "c.ts", group: "fold" },
  { id: "d", label: "d.ts", closeLabel: "Close d.ts" },
];

function overflow(room: number) {
  Element.prototype.scrollIntoView = () => {};
  vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(1000 + room);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1000);
}

function layout() {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const item = this.closest<HTMLElement>("[data-reorder-item]");
    if (item && !item.hasAttribute("aria-hidden")) {
      const items = [...document.querySelectorAll<HTMLElement>("[data-reorder-item]")];
      return new DOMRect(items.indexOf(item) * 100, 0, 100, 36);
    }
    return new DOMRect(0, 0, 1000, 36);
  });
}

function pointer(element: EventTarget, type: string, x: number, y: number) {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    button: 0,
    buttons: type === "pointerup" ? 0 : 1,
  });
  Object.defineProperties(event, { pointerId: { value: 1 }, isPrimary: { value: true } });
  act(() => {
    element.dispatchEvent(event);
  });
}

function drag(element: HTMLElement, x: number) {
  const rect = element.getBoundingClientRect();
  pointer(element, "pointerdown", rect.x + 10, 10);
  pointer(window, "pointermove", rect.x + 30, 10);
  pointer(window, "pointermove", x, 10);
  pointer(window, "pointerup", x, 10);
}

describe("TabStrip groups", () => {
  it("draws a chip before each group and folds a collapsed group's tabs away", () => {
    render(<TabStrip label="Tabs" tabs={tabs} groups={groups} active="a" onSelect={vi.fn()} />);
    const work = screen.getByRole("button", { name: "Work" });
    expect(work.getAttribute("aria-expanded")).toBe("true");
    const folded = screen.getByRole("button", { name: "Unnamed group, folded" });
    expect(folded.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("tab", { name: "c.ts" })).toBeNull();
    expect(screen.getAllByRole("tab").map((tab) => tab.getAttribute("aria-label"))).toEqual(["a.ts", "b.ts", "d.ts"]);
  });

  it("folds or unfolds a group from its chip", () => {
    const onToggleGroup = vi.fn();
    render(
      <TabStrip label="Tabs" tabs={tabs} groups={groups} active="a" onSelect={vi.fn()} onToggleGroup={onToggleGroup} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Work" }));
    fireEvent.click(screen.getByRole("button", { name: "Unnamed group, folded" }));
    expect(onToggleGroup.mock.calls).toEqual([["work"], ["fold"]]);
  });

  it("skips folded tabs when moving with the arrows", () => {
    const onSelect = vi.fn();
    render(<TabStrip label="Tabs" tabs={tabs} groups={groups} active="b" onSelect={onSelect} />);
    fireEvent.keyDown(screen.getByRole("tab", { name: "b.ts" }), { key: "ArrowRight" });
    expect(onSelect).toHaveBeenCalledWith("d");
    fireEvent.keyDown(screen.getByRole("tab", { name: "b.ts" }), { key: "Enter" });
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("opens a group's menu on a right-click of its chip", async () => {
    const ungroup = vi.fn();
    render(
      <TabStrip
        label="Tabs"
        tabs={tabs}
        groups={[{ ...groups[0]!, menu: <MenuItem label="Ungroup" onSelect={ungroup} /> }]}
        active="a"
        onSelect={vi.fn()}
      />,
    );
    fireEvent.contextMenu(screen.getByRole("button", { name: "Work" }));
    const menu = await screen.findByRole("menu", { name: "Work actions" });
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Ungroup" }));
    expect(ungroup).toHaveBeenCalled();
  });

  it("moves a tab by keyboard but never a chip", () => {
    const onReorder = vi.fn();
    render(
      <TabStrip label="Tabs" tabs={tabs} groups={groups} active="d" onSelect={vi.fn()} onReorder={onReorder} onMoveGroup={vi.fn()} />,
    );
    fireEvent.keyDown(screen.getByRole("button", { name: "Work" }), { key: "ArrowRight", altKey: true, shiftKey: true });
    expect(onReorder).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByRole("tab", { name: "d.ts" }), { key: "ArrowRight", altKey: true, shiftKey: true });
    expect(onReorder).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByRole("tab", { name: "a.ts" }), { key: "ArrowRight", altKey: true, shiftKey: true });
    expect(onReorder).toHaveBeenCalledWith("a", 1);
  });

  it("drags a tab past another and says which group it lands in", () => {
    layout();
    const onReorder = vi.fn();
    render(
      <TabStrip label="Tabs" tabs={tabs} groups={groups} active="a" onSelect={vi.fn()} onReorder={onReorder} />,
    );
    const d = screen.getByRole("tab", { name: "d.ts" });
    drag(d, 160);
    expect(onReorder).toHaveBeenCalled();
    const [id, , group] = onReorder.mock.calls.at(-1)!;
    expect(id).toBe("d");
    expect(group === "work" || group === null).toBe(true);
  });

  it("drags a group by its chip to before another tab", () => {
    layout();
    const onMoveGroup = vi.fn();
    render(
      <TabStrip label="Tabs" tabs={tabs} groups={groups} active="a" onSelect={vi.fn()} onMoveGroup={onMoveGroup} />,
    );
    drag(screen.getByRole("button", { name: "Work" }), 590);
    expect(onMoveGroup).toHaveBeenCalled();
    expect(onMoveGroup.mock.calls.at(-1)![0]).toBe("work");
  });
});

describe("TabStrip extras", () => {
  it("lists every tab in Search tabs once they don't fit, picking or closing from there", async () => {
    overflow(400);
    const onSelect = vi.fn();
    const onClose = vi.fn();
    render(
      <TabStrip label="Open files" tabs={tabs} active="a" onSelect={onSelect} onClose={onClose} end={<span>End</span>} />,
    );
    const search = await screen.findByRole("button", { name: "Search tabs" });
    fireEvent.click(search);
    const box = await screen.findByPlaceholderText("Search tabs");
    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(4);
    expect(options[0]!.getAttribute("aria-checked") ?? options[0]!.getAttribute("aria-selected")).toBeTruthy();
    fireEvent.change(box, { target: { value: "zzz" } });
    expect(await screen.findByText("No tabs match")).toBeTruthy();
    fireEvent.change(box, { target: { value: "" } });
    const closers = screen.getAllByRole("button", { name: "Close b.ts" });
    fireEvent.click(closers.at(-1)!);
    expect(onClose).toHaveBeenCalledWith("b");
    fireEvent.click(screen.getByRole("option", { name: /d\.ts/ }));
    expect(onSelect).toHaveBeenCalledWith("d");
    await waitFor(() => expect(screen.queryByPlaceholderText("Search tabs")).toBeNull());
  });

  it("hides Search tabs while everything fits", () => {
    overflow(0);
    render(<TabStrip label="Open files" tabs={tabs} active="a" onSelect={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Search tabs" })).toBeNull();
  });

  it("mutes and unmutes a tab playing sound", () => {
    const onToggle = vi.fn();
    const { rerender } = render(
      <TabStrip label="Tabs" tabs={[{ id: "v", label: "Video", sound: { muted: false, onToggle } }]} active="v" onSelect={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Mute tab" }));
    expect(onToggle).toHaveBeenCalledTimes(1);
    rerender(
      <TabStrip label="Tabs" tabs={[{ id: "v", label: "Video", sound: { muted: true, onToggle } }]} active="v" onSelect={vi.fn()} />,
    );
    expect(screen.getByRole("button", { name: "Unmute tab" })).toBeTruthy();
  });

  it("names the agents working in a tab in its tooltip", async () => {
    render(
      <TooltipProvider delayDuration={0}>
        <TabStrip
          label="Tabs"
          tabs={[
            {
              id: "p",
              label: "Page",
              full: "Page title",
              icon: <svg />,
              working: [
                { id: "s", name: "Scout", face: <span>S</span>, tone: "green", doing: "Adding the kick" },
                { id: "r", name: "Rae", face: <span>R</span> },
              ],
            },
          ]}
          active={null}
          onSelect={vi.fn()}
        />
      </TooltipProvider>,
    );
    const tab = screen.getByRole("tab", { name: "Page title" });
    fireEvent.focus(tab);
    fireEvent.pointerMove(tab);
    await waitFor(() =>
      expect(document.body.textContent).toContain("Page title. Scout: Adding the kick. Rae is working here"),
    );
  });

  it("hints which tab may be picked next and opens its menu on a right-click", async () => {
    const onApproach = vi.fn();
    const pin = vi.fn();
    render(
      <TabStrip
        label="Tabs"
        tabs={[{ id: "m", label: "Menu tab", menu: <MenuItem label="Pin" onSelect={pin} /> }]}
        active="m"
        onSelect={vi.fn()}
        onApproach={onApproach}
      />,
    );
    const tab = screen.getByRole("tab", { name: "Menu tab" });
    fireEvent.pointerEnter(tab);
    fireEvent.focus(tab);
    expect(onApproach).toHaveBeenCalledWith("m");
    fireEvent.contextMenu(tab);
    fireEvent.click(within(await screen.findByRole("menu", { name: "Menu tab actions" })).getByRole("menuitem", { name: "Pin" }));
    expect(pin).toHaveBeenCalled();
  });

  it("keeps a control after the last tab and draws the window's own row", () => {
    render(
      <TabStrip label="Tabs" tabs={tabs.slice(3)} active="d" onSelect={vi.fn()} windowEdge after={<button type="button">New tab</button>} />,
    );
    expect(screen.getByRole("button", { name: "New tab" })).toBeTruthy();
  });
});
