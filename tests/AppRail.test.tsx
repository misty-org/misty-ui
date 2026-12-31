import { useState } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { IconButton } from "../desktop/src/controls/IconButton";
import { MistyMark } from "../desktop/src/icons/MistyMark";
import { AppRail } from "../desktop/src/navigation/AppRail";
import railCss from "../desktop/src/navigation/rail/rail.css?raw";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "../desktop/src/overlays/DropdownMenu";
import { MenuItem } from "../desktop/src/overlays/MenuItem";
import { CallControl } from "../desktop/src/patterns/call/CallStage";
import { RailAudioControls } from "../desktop/src/patterns/call/RailAudioControls";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function Demo({ select = vi.fn(), change = vi.fn() }) {
  const [pinned, setPinned] = useState(["Chats", "Projects"]);
  return (
    <>
      <AppRail
        side="left"
        start={
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <IconButton label="Mode">
                <MistyMark size={20} />
              </IconButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <MenuItem label="Workbench" />
            </DropdownMenuContent>
          </DropdownMenu>
        }
        end={<IconButton label="Settings">S</IconButton>}
        items={["Chats", "Projects", "Library"].map((label) => ({
          id: label,
          icon: <span aria-hidden>{label[0]}</span>,
          label,
          active: label === "Projects",
          count: label === "Projects" ? 2 : undefined,
          onSelect: () => select(label),
        }))}
        pinned={pinned}
        onPinnedChange={(next) => {
          change(next);
          setPinned(next);
        }}
      />
      <IconButton label="Outside">O</IconButton>
    </>
  );
}

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const key = (target: HTMLElement, key: string) =>
  fireEvent.keyDown(target, { key });

it("keeps the mode mark's native stroke and full contrast when the menu opens", async () => {
  render(
    <>
      <style>{railCss}</style>
      <MistyMark size={20} data-testid="native-mark" />
      <Demo />
    </>,
  );
  const svg = button("Mode").querySelector("svg")!;
  const checkMark = () => {
    const style = getComputedStyle(svg);
    expect(style.opacity).toBe("1");
    expect(svg.getAttribute("stroke-width")).toBe(
      screen.getByTestId("native-mark").getAttribute("stroke-width"),
    );
    // Compare with the same glyph outside the rail. jsdom ignores SVG presentation attributes.
    expect(style.strokeWidth).toBe(
      getComputedStyle(screen.getByTestId("native-mark")).strokeWidth,
    );
  };
  checkMark();
  key(button("Mode"), "Enter");
  await screen.findByRole("menuitem", { name: "Workbench" });
  checkMark();
});

it("forwards Ctrl and Command on pins and leaves menu selections argument-free", async () => {
  const select = vi.fn();
  render(
    <AppRail
      side="right"
      items={[
        {
          id: "chats",
          label: "Chats",
          icon: <span aria-hidden>C</span>,
          onSelect: select,
        },
        {
          id: "library",
          label: "Library",
          icon: <span aria-hidden>L</span>,
          onSelect: vi.fn(),
        },
      ]}
      pinned={["chats"]}
      onPinnedChange={vi.fn()}
    />,
  );
  fireEvent.click(button("Chats"), { ctrlKey: true });
  fireEvent.click(button("Chats"), { metaKey: true });
  key(button("More"), "Enter");
  key(await screen.findByRole("menuitem", { name: "Chats" }), "Enter");
  expect(select.mock.calls).toEqual([
    [{ ctrlKey: true, metaKey: false }],
    [{ ctrlKey: false, metaKey: true }],
    [],
  ]);
});

it("includes composed triggers in one vertical tab stop and leaves Enter to menus", async () => {
  const select = vi.fn();
  render(<Demo select={select} />);
  const active = button("Projects (2)");
  expect(active.getAttribute("aria-current")).toBe("page");
  expect(active.tabIndex).toBe(0);
  const mode = button("Mode");
  const settings = button("Settings");
  expect(mode.tabIndex).toBe(-1);
  act(() => active.focus());
  key(active, "Home");
  expect(document.activeElement).toBe(mode);
  key(mode, "ArrowUp");
  expect(document.activeElement).toBe(settings);
  key(settings, "ArrowDown");
  expect(document.activeElement).toBe(mode);
  key(mode, "ArrowDown");
  expect(document.activeElement).toBe(button("Chats"));
  expect(screen.queryByRole("menu")).toBeNull();
  fireEvent.click(button("Chats"));
  expect(select).toHaveBeenCalledWith("Chats");
  key(button("Chats"), "End");
  expect(document.activeElement).toBe(settings);
  expect(settings.tabIndex).toBe(0);
  expect(active.tabIndex).toBe(-1);
  key(settings, "Home");
  key(mode, "Enter");
  expect(
    await screen.findByRole("menuitem", { name: "Workbench" }),
  ).toBeTruthy();
});

it.each(["Enter", " "])(
  "reaches both audio controls with arrows and opens Account using %s",
  async (activation) => {
    render(
      <AppRail
        side="left"
        pinned={[]}
        onPinnedChange={vi.fn()}
        items={[]}
        end={
          <div data-rail-account="">
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <IconButton label="Account">A</IconButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <MenuItem label="Profile" />
              </DropdownMenuContent>
            </DropdownMenu>
            <IconButton label="Mute">M</IconButton>
            <IconButton label="Deafen">D</IconButton>
          </div>
        }
      />,
    );
    const account = button("Account");
    act(() => account.focus());
    key(account, "ArrowDown");
    expect(document.activeElement).toBe(button("Mute"));
    key(button("Mute"), "ArrowDown");
    expect(document.activeElement).toBe(button("Deafen"));
    expect(screen.queryByRole("menu")).toBeNull();
    key(button("Deafen"), "ArrowUp");
    key(button("Mute"), "ArrowUp");
    expect(document.activeElement).toBe(account);
    key(account, activation);
    expect(
      await screen.findByRole("menuitem", { name: "Profile" }),
    ).toBeTruthy();
  },
);

it("exposes pinned destination menus to auto-hide and keeps the primary action separate", async () => {
  const select = vi.fn();
  const change = vi.fn();
  render(<Demo change={change} select={select} />);
  const chats = button("Chats");
  expect(chats.getAttribute("aria-expanded")).toBe("false");
  fireEvent.keyDown(chats, { key: "F10", shiftKey: true });
  const unpin = await screen.findByRole("menuitem", { name: "Unpin Chats" });
  expect(chats.getAttribute("aria-expanded")).toBe("true");
  expect(select).not.toHaveBeenCalled();
  fireEvent.click(unpin);
  expect(change).toHaveBeenCalledWith(["Projects"]);
});

it.each(["right-click", "Shift+F10"])(
  "marks a portaled audio menu open on the rail during %s without toggling audio",
  async (method) => {
    const toggle = vi.fn();
    render(
      <RailAudioControls>
        <CallControl
          quiet
          label="Mute"
          menuLabel="Microphone settings"
          menu={<MenuItem label="Default input" />}
          onClick={toggle}
        >
          M
        </CallControl>
      </RailAudioControls>,
    );
    const mute = button("Mute");
    expect(mute.getAttribute("aria-haspopup")).toBe("menu");
    expect(mute.getAttribute("aria-expanded")).toBe("false");
    if (method === "right-click") fireEvent.contextMenu(mute);
    else fireEvent.keyDown(mute, { key: "F10", shiftKey: true });
    expect(
      await screen.findByRole("menuitem", { name: "Default input" }),
    ).toBeTruthy();
    expect(mute.getAttribute("aria-expanded")).toBe("true");
    key(screen.getByRole("menu"), "Escape");
    await waitFor(() =>
      expect(mute.getAttribute("aria-expanded")).toBe("false"),
    );
    expect(toggle).not.toHaveBeenCalled();
  },
);

it("keeps Customize open for repeated changes and makes unpinned destinations reachable", async () => {
  const change = vi.fn();
  const select = vi.fn();
  render(<Demo change={change} select={select} />);
  const more = button("More");
  key(more, "Enter");
  const customize = await screen.findByRole("menuitem", { name: "Customize" });
  key(customize, "ArrowRight");
  const projects = await screen.findByRole("menuitemcheckbox", {
    name: "Projects",
  });
  expect(projects.getAttribute("aria-checked")).toBe("true");
  fireEvent.click(projects);
  expect(change).toHaveBeenLastCalledWith(["Chats"]);
  expect(button("More, Projects (2)")).toBe(more);
  expect(more.getAttribute("aria-current")).toBe("page");
  expect(projects.getAttribute("aria-checked")).toBe("false");
  const library = screen.getByRole("menuitemcheckbox", { name: "Library" });
  fireEvent.click(library);
  expect(change).toHaveBeenLastCalledWith(["Chats", "Library"]);
  expect(button("Library")).toBeTruthy();
  expect(library.getAttribute("aria-checked")).toBe("true");
  key(library, "ArrowLeft");
  await waitFor(() => expect(document.activeElement).toBe(customize));
  key(screen.getByRole("menuitem", { name: /^Projects/ }), "Enter");
  expect(select).toHaveBeenCalledWith("Projects");
  await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
});

it("returns focus on Escape and respects a destination that takes focus itself", async () => {
  render(<Demo select={vi.fn(() => button("Outside").focus())} />);
  const more = button("More");
  act(() => more.focus());
  key(more, "Enter");
  const library = await screen.findByRole("menuitem", { name: "Library" });
  key(library, "Escape");
  await waitFor(() => expect(document.activeElement).toBe(more));
  key(more, "Enter");
  key(await screen.findByRole("menuitem", { name: "Library" }), "Enter");
  await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  expect(document.activeElement).toBe(button("Outside"));
});

it("uses window resize when ResizeObserver is unavailable", () => {
  vi.stubGlobal("ResizeObserver", undefined);
  render(<Demo />);
  const rail = screen.getByRole("toolbar");
  expect(rail.style.getPropertyValue("--rail-slot")).toBe("52px");
  const bounds = vi.spyOn(rail, "getBoundingClientRect");
  bounds.mockReturnValue(new DOMRect(0, 0, 48, 144));
  fireEvent.resize(window);
  expect(screen.queryByRole("button", { name: "Chats" })).toBeNull();
  expect(button("More, Projects (2)")).toBeTruthy();
  bounds.mockReturnValue(new DOMRect(0, 0, 48, 240));
  fireEvent.resize(window);
  expect(button("Projects (2)")).toBeTruthy();
});

it("folds pins into More on resize, preserves focus and never changes the saved pins", () => {
  const change = vi.fn();
  let resize!: (height: number) => void;
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private callback: ResizeObserverCallback) {}
      observe(target: Element) {
        if (target.getAttribute("role") === "toolbar") {
          resize = (height) =>
            this.callback(
              [{ target, contentRect: { width: 48, height } } as ResizeObserverEntry],
              this as unknown as ResizeObserver,
            );
        }
      }
      disconnect() {}
      unobserve() {}
    },
  );
  render(<Demo change={change} />);
  act(() => resize(240));
  act(() => button("Projects (2)").focus());
  act(() => resize(239));
  expect(document.activeElement).toBe(button("More, Projects (2)"));
  expect(screen.queryByRole("button", { name: "Projects (2)" })).toBeNull();
  act(() => resize(144));
  expect(screen.queryByRole("button", { name: "Chats" })).toBeNull();
  expect(button("Settings")).toBeTruthy();
  act(() => resize(240));
  expect(button("Projects (2)")).toBeTruthy();
  expect(document.activeElement).toBe(button("More"));
  act(() => button("Chats").focus());
  act(() => button("Outside").focus());
  act(() => resize(144));
  expect(document.activeElement).toBe(button("Outside"));
  expect(change).not.toHaveBeenCalled();
});

function WorkbenchRail({
  side = "left",
  hide = false,
  open = vi.fn(),
  pin = true,
}: {
  side?: "left" | "right";
  hide?: boolean;
  open?: () => void;
  pin?: boolean;
}) {
  const [autoHide, setHide] = useState(hide);
  const [pinned, setPinned] = useState(pin ? ["docs"] : []);
  return (
    <AppRail
      side={side}
      start={<IconButton label="Modes">M</IconButton>}
      end={
        <div data-rail-account="">
          <IconButton label="Profile">A</IconButton>
          <IconButton label="Audio">H</IconButton>
        </div>
      }
      bottomItems={[
        {
          id: "shortcuts",
          label: "Shortcuts",
          icon: <span aria-hidden>R</span>,
          onSelect: open,
        },
      ]}
      items={[
        {
          id: "docs",
          label: "Documents",
          icon: <span aria-hidden>D</span>,
          onSelect: open,
        },
      ]}
      pinned={pinned}
      onPinnedChange={setPinned}
      autoHide={autoHide}
      onAutoHideChange={setHide}
    />
  );
}
it.each(["left", "right"] as const)(
  "opens the %s rail from the edge after intent and holds it for menus",
  (side) => {
    vi.useFakeTimers();
    try {
      const { container } = render(<WorkbenchRail side={side} hide />);
      const frame = container.querySelector("[data-app-rail-frame]")!;
      const lip = container.querySelector("[data-app-rail-edge-lip]")!;
      expect(frame.getAttribute("data-app-rail-frame")).toBe(side);
      const mode = () => frame.getAttribute("data-app-rail-auto-hide");
      const tick = (ms: number) =>
        act(() => {
          vi.advanceTimersByTime(ms);
        });
      fireEvent.pointerEnter(lip, { buttons: 1 });
      tick(100);
      expect(mode()).toBe("hidden");
      fireEvent.pointerLeave(lip);
      fireEvent.pointerEnter(lip, { buttons: 0 });
      tick(50);
      expect(mode()).toBe("hidden");
      tick(50);
      expect(mode()).toBe("peeking");
      const account = button("Profile");
      account.setAttribute("aria-haspopup", "menu");
      account.setAttribute("aria-expanded", "true");
      fireEvent.pointerLeave(lip);
      tick(400);
      expect(mode()).toBe("peeking");
      account.setAttribute("aria-expanded", "false");
      tick(400);
      expect(mode()).toBe("hidden");
      // Model keyboard modality after a pointer drag. jsdom does not synthesize Tab traversal.
      const matches = account.matches.bind(account);
      vi.spyOn(account, "matches").mockImplementation(
        (query) => query === ":focus-visible" || matches(query),
      );
      key(document.body, "Tab");
      act(() => account.focus());
      expect(mode()).toBe("peeking");
    } finally {
      vi.useRealTimers();
    }
  },
);
it("keeps More only while it holds a page, and never closes its open menu", async () => {
  render(<WorkbenchRail pin={false} />);
  key(button("More"), "Enter");
  expect(
    await screen.findByRole("menuitem", { name: "Documents" }),
  ).toBeTruthy();
  key(screen.getByRole("menuitem", { name: "Customize" }), "ArrowRight");
  const item = await screen.findByRole("menuitemcheckbox", {
    name: "Documents",
  });
  expect(
    screen.getByRole("menuitemcheckbox", { name: "Auto-hide rail" }),
  ).toBeTruthy();
  fireEvent.click(item);
  expect(item.getAttribute("aria-checked")).toBe("true");
  key(item, "Escape");
  await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  expect(screen.queryByRole("button", { name: "More" })).toBeNull();
  expect(button("Documents")).toBeTruthy();
});
it("folds into More only when the rail is too short and always keeps the account available", async () => {
  vi.stubGlobal("ResizeObserver", undefined);
  const open = vi.fn();
  render(<WorkbenchRail open={open} />);
  const rail = screen.getByRole("toolbar");
  const bounds = vi.spyOn(rail, "getBoundingClientRect");
  bounds.mockReturnValue(new DOMRect(0, 0, 48, 192));
  fireEvent.resize(window);
  expect(button("Documents")).toBeTruthy();
  expect(button("Shortcuts")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "More" })).toBeNull();
  bounds.mockReturnValue(new DOMRect(0, 0, 48, 144));
  fireEvent.resize(window);
  expect(screen.queryByRole("button", { name: "Shortcuts" })).toBeNull();
  expect(button("Profile")).toBeTruthy();
  key(button("More"), "Enter");
  key(await screen.findByRole("menuitem", { name: "Shortcuts" }), "Enter");
  expect(open).toHaveBeenCalledTimes(1);
});

it("renders all pinned destinations in one flat list with no More and no gap", () => {
  const select = vi.fn();
  const labels = ["Work", "Tasks", "Hub", "Chats", "Library"];
  render(
    <AppRail
      side="left"
      end={<IconButton label="Account">A</IconButton>}
      items={labels.map((label) => ({
        id: label.toLowerCase(),
        label,
        icon: <span>{label[0]}</span>,
        onSelect: () => select(label),
      }))}
      pinned={labels.map((label) => label.toLowerCase())}
      onPinnedChange={vi.fn()}
    />,
  );
  const rail = screen.getByRole("toolbar");
  expect(rail.querySelector("[data-rail-gap]")).toBeNull();
  const ordered = Array.from(rail.querySelectorAll("[data-rail-control]")).map(
    (node) => node.getAttribute("data-rail-control"),
  );
  expect(ordered).toEqual(["work", "tasks", "hub", "chats", "library"]);
  fireEvent.click(button("Chats"));
  expect(select).toHaveBeenCalledWith("Chats");
});

it("puts the Space's places in its tray and the person's own right under it", async () => {
  const items = ["Work:space", "Social:space", "Bots:yours", "Hub:yours"].map(
    (entry) => {
      const [label, group] = entry.split(":") as [string, string];
      return {
        id: label,
        label,
        group,
        icon: <span aria-hidden>{label[0]}</span>,
        onSelect: vi.fn(),
      };
    },
  );
  const { container, rerender } = render(
    <AppRail
      side="left"
      space={<IconButton label="Acme">A</IconButton>}
      items={items}
      pinned={items.map(({ id }) => id)}
      onPinnedChange={vi.fn()}
    />,
  );
  const order = () =>
    [
      ...container.querySelectorAll("[data-rail-control], [data-rail-gap]"),
    ].map((node) => node.getAttribute("data-rail-control") ?? "gap");
  expect(order()).toEqual([
    "space",
    "Work",
    "Social",
    "Bots",
    "Hub",
    "gap",
  ]);
  const tray = container.querySelector("[data-rail-tray]")!;
  expect(tray.getAttribute("data-rail-tray")).toBe("open");
  expect(tray.querySelectorAll("[data-rail-control]")).toHaveLength(3);
  fireEvent.contextMenu(container.querySelector("[data-rail-gap]")!);
  const bots = await screen.findByRole("menuitemcheckbox", { name: "Bots" });
  expect(bots.getAttribute("aria-checked")).toBe("true");
  key(bots, "Escape");
  await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());

  rerender(
    <AppRail
      side="left"
      space={<IconButton label="Acme">A</IconButton>}
      items={items}
      pinned={["Bots", "Hub"]}
      onPinnedChange={vi.fn()}
    />,
  );
  expect(order()).toEqual(["space", "Bots", "Hub", "more", "gap"]);
  key(button("More"), "Enter");
  await screen.findByRole("menuitem", { name: "Work" });
  expect(screen.getAllByRole("separator")).toHaveLength(2);
});

it("folds the Space's places away without moving them into More", () => {
  const items = ["Work:space", "Social:space", "Bots:yours"].map((entry) => {
    const [label, group] = entry.split(":") as [string, string];
    return { id: label, label, group, icon: <span aria-hidden />, onSelect: vi.fn() };
  });
  const rail = (spaceOpen: boolean, pinned: string[]) => (
    <AppRail
      side="left"
      space={<IconButton label="Acme">A</IconButton>}
      spaceOpen={spaceOpen}
      items={items}
      pinned={pinned}
      onPinnedChange={vi.fn()}
    />
  );
  const { rerender } = render(rail(false, ["Work", "Social", "Bots"]));
  expect(screen.queryByRole("button", { name: "Work" })).toBeNull();
  expect(screen.queryByRole("button", { name: "More" })).toBeNull();
  expect(button("Acme")).toBeTruthy();
  expect(button("Bots")).toBeTruthy();
  rerender(rail(true, ["Work", "Social", "Bots"]));
  expect(button("Work")).toBeTruthy();
  rerender(rail(false, ["Work", "Bots"]));
  expect(button("More")).toBeTruthy();
});

it("wears the Space's colors behind its tray, unseen by assistive technology", () => {
  const { container } = render(
    <AppRail
      side="left"
      space={<IconButton label="Acme">A</IconButton>}
      spaceTint={'url("blob:picture")'}
      items={[{ id: "Work", label: "Work", group: "space", icon: <span />, onSelect: vi.fn() }]}
      pinned={["Work"]}
      onPinnedChange={vi.fn()}
    />,
  );
  const tint = container.querySelector("[data-rail-tray-tint]")!;
  expect(tint.getAttribute("aria-hidden")).toBe("true");
  expect((tint.firstElementChild as HTMLElement).style.backgroundImage).toContain("blob:picture");
});
