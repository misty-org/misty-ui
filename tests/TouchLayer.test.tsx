import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Pencil, Trash2 } from "lucide-react";
import { createContext, useContext, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  BottomSheet,
  BottomSheetTitle,
  CommandPalette,
  CommandPaletteSplit,
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  FormFactorProvider,
  FramedPage,
  IconButton,
  ListRow,
  MenuCheckItem,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSubmenu,
  NoticeViewport,
  notify,
  OptionSelect,
  Popover,
  PopoverContent,
  PopoverTrigger,
  ProfileCardBanner,
  ProfileCardGroup,
  ProfileCardHeader,
  ProfileCardName,
  ProfileCardStatus,
  resetNotices,
  RowActions,
  RowTools,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  SheetContent,
  SheetTitle,
  StackNavigator,
  StackPage,
  SwipeRow,
  TabBar,
  TabBarItem,
  Tooltip,
  TooltipProvider,
  useStack,
  WorkspaceOverlay,
  type StackRoute,
} from "../desktop/src";

afterEach(() => {
  cleanup();
  resetNotices();
  vi.useRealTimers();
});

function touch(node: ReactNode) {
  return render(
    <FormFactorProvider value="touch">
      <TooltipProvider>{node}</TooltipProvider>
    </FormFactorProvider>,
  );
}

describe("menus on touch", () => {
  it("opens a dropdown as an action sheet of the same rows", () => {
    const rename = vi.fn();
    touch(
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconButton label="More">
            <Pencil />
          </IconButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent aria-label="Chat actions">
          <MenuItem icon={Pencil} label="Rename" shortcut="R" onSelect={rename} />
          <MenuItem icon={Trash2} label="Delete" danger />
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    const trigger = screen.getByRole("button", { name: "More" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    const sheet = screen.getByRole("dialog");
    expect(sheet.getAttribute("data-slot")).toBe("bottom-sheet");
    expect(screen.getByRole("menu", { name: "Chat actions" })).toBeTruthy();
    const row = screen.getByRole("menuitem", { name: "Rename" });
    expect(row.textContent).not.toContain("R".repeat(2));
    expect(screen.queryByText("R", { selector: "kbd, kbd *" })).toBeNull();
    fireEvent.click(row);
    expect(rename).toHaveBeenCalledOnce();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });

  it("keeps a check row's sheet open and checks it, and picks a radio row", () => {
    function Menu() {
      const [on, setOn] = useState(false);
      const [order, setOrder] = useState("name");
      return (
        <DropdownMenu defaultOpen>
          <DropdownMenuTrigger>Display</DropdownMenuTrigger>
          <DropdownMenuContent aria-label="Display">
            <MenuCheckItem label="Show owner" checked={on} onCheckedChange={setOn} />
            <MenuRadioGroup value={order} onValueChange={setOrder}>
              <MenuRadioItem value="name" label="Name" />
              <MenuRadioItem value="date" label="Date" />
            </MenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    }
    touch(<Menu />);
    const check = screen.getByRole("menuitemcheckbox", { name: "Show owner" });
    fireEvent.click(check);
    expect(check.getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("menu", { name: "Display" })).toBeTruthy();
    const date = screen.getByRole("menuitemradio", { name: "Date" });
    fireEvent.click(date);
    expect(date.getAttribute("aria-checked")).toBe("true");
    expect(
      screen.getByRole("button", { name: "Display", hidden: true }).getAttribute("aria-expanded"),
    ).toBe("false");
  });

  it("opens a submenu as a page with a way back", () => {
    const move = vi.fn();
    touch(
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent aria-label="File">
          <MenuSubmenu label="Move to">
            <MenuItem label="Drafts" onSelect={move} />
          </MenuSubmenu>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    fireEvent.click(screen.getByRole("menuitem", { name: "Move to" }));
    const drafts = screen.getByRole("menuitem", { name: "Drafts" });
    expect(drafts).toBeTruthy();
    const pages = document.querySelectorAll<HTMLElement>("[data-slot=action-sheet-page]");
    expect(pages.length).toBe(2);
    expect(pages[0].hidden).toBe(true);
    expect(pages[1].hidden).toBe(false);
    fireEvent.click(drafts);
    expect(move).toHaveBeenCalledOnce();
  });

  it("opens a context menu on a long press", () => {
    vi.useFakeTimers();
    touch(
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <div data-testid="row">A message</div>
        </ContextMenuTrigger>
        <ContextMenuContent aria-label="Message actions">
          <MenuItem label="Reply" />
        </ContextMenuContent>
      </ContextMenu>,
    );
    const row = screen.getByTestId("row");
    const down = new MouseEvent("pointerdown", {
      bubbles: true,
      clientX: 5,
      clientY: 5,
      button: 0,
    });
    Object.defineProperty(down, "pointerId", { value: 1 });
    Object.defineProperty(down, "pointerType", { value: "touch" });
    Object.defineProperty(down, "isPrimary", { value: true });
    act(() => {
      row.dispatchEvent(down);
    });
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(screen.getByRole("menuitem", { name: "Reply" })).toBeTruthy();
  });

  it("keeps a row's ⋯ unseen but reachable, and opens it from the keyboard", () => {
    touch(
      <div className="group/row" data-testid="row" tabIndex={0}>
        Row
        <RowActions label="Row actions">
          <MenuItem label="Pin" />
        </RowActions>
      </div>,
    );
    const more = screen.getByRole("button", { name: "Row actions" });
    expect(more.closest(".sr-only")).toBeTruthy();
    expect(more.getAttribute("aria-haspopup")).toBe("menu");
    fireEvent.click(more);
    expect(screen.getByRole("menuitem", { name: "Pin" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent.keyDown(screen.getByTestId("row"), {
      key: "F10",
      shiftKey: true,
    });
    expect(screen.getByRole("menuitem", { name: "Pin" })).toBeTruthy();
  });

  it("gives a context menu an unseen way in for a screen reader or a keyboard", () => {
    touch(
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <div data-testid="message" tabIndex={0}>
            A message
          </div>
        </ContextMenuTrigger>
        <ContextMenuContent aria-label="Message actions">
          <MenuItem label="Reply" />
        </ContextMenuContent>
      </ContextMenu>,
    );
    const actions = screen.getByRole("button", { name: "Message actions" });
    expect(actions.closest(".sr-only")).toBeTruthy();
    fireEvent.click(actions);
    expect(screen.getByRole("menuitem", { name: "Reply" })).toBeTruthy();
  });

  it("opens the profile card as a sheet with its status row", () => {
    const status = vi.fn();
    touch(
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger>Ana</DropdownMenuTrigger>
        <DropdownMenuContent kind="card" aria-label="Profile">
          <ProfileCardBanner />
          <ProfileCardHeader face={<span>A</span>} />
          <ProfileCardName
            name="Ana"
            status={<ProfileCardStatus text="Writing" onSelect={status} />}
          />
          <ProfileCardGroup>
            <MenuItem label="Edit profile" />
          </ProfileCardGroup>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    const row = screen.getByRole("menuitem", { name: "Writing" });
    expect(screen.getByRole("menuitem", { name: "Edit profile" })).toBeTruthy();
    fireEvent.click(row);
    expect(status).toHaveBeenCalledOnce();
    expect(
      screen.getByRole("button", { name: "Ana", hidden: true }).getAttribute("aria-expanded"),
    ).toBe("false");
  });
});

describe("dialogs on touch", () => {
  it("draws a dialog as a bottom sheet with its footer stacked", () => {
    touch(
      <Dialog defaultOpen>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Rename</DialogTitle>
          <DialogFooter>
            <span>Cancel</span>
            <span>Save</span>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    );
    const sheet = screen.getByRole("dialog", { name: "Rename" });
    expect(sheet.getAttribute("data-slot")).toBe("bottom-sheet");
    const footer = sheet.querySelector("[data-slot=dialog-footer]");
    expect(footer?.className).toContain("flex-col");
  });

  it("closes a bottom sheet from its scrim's Escape", () => {
    const changed = vi.fn();
    touch(
      <BottomSheet defaultOpen onOpenChange={changed} detents={[0.5, 1]}>
        <BottomSheetTitle>Details</BottomSheetTitle>
      </BottomSheet>,
    );
    expect(screen.getByRole("dialog", { name: "Details" })).toBeTruthy();
    fireEvent.keyDown(document.activeElement ?? document.body, {
      key: "Escape",
    });
    expect(changed).toHaveBeenCalledWith(false);
  });

  it("draws a side sheet as a full-height sheet", () => {
    touch(
      <Sheet defaultOpen>
        <SheetContent aria-describedby={undefined}>
          <SheetTitle>Filters</SheetTitle>
        </SheetContent>
      </Sheet>,
    );
    const sheet = screen.getByRole("dialog", { name: "Filters" });
    expect(sheet.getAttribute("data-slot")).toBe("bottom-sheet");
    expect(sheet.style.height).toBe("100%");
  });

  it("draws a workspace overlay as a full-height sheet that closes itself", () => {
    const close = vi.fn();
    touch(
      <WorkspaceOverlay open ariaLabel="Settings" onClose={close}>
        <p>Profile</p>
      </WorkspaceOverlay>,
    );
    const sheet = screen.getByRole("dialog", { name: "Settings" });
    expect(sheet.getAttribute("data-slot")).toBe("bottom-sheet");
    expect(sheet.style.height).toBe("100%");
    expect(sheet.textContent).toContain("Profile");
    fireEvent.keyDown(document.activeElement ?? document.body, {
      key: "Escape",
    });
    expect(close).toHaveBeenCalledOnce();
  });

  function expectOnScreen(name: string) {
    const sheet = screen.getByRole("dialog", { name });
    expect(sheet.style.transform).not.toBe("translate3d(0, 100%, 0)");
    const scrim = document.querySelector<HTMLElement>("[data-slot=bottom-sheet-scrim]");
    expect(scrim?.style.opacity).not.toBe("0");
    return sheet;
  }

  function Opener({ children }: { children: (open: boolean, close: () => void) => ReactNode }) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Open it
        </button>
        {children(open, () => setOpen(false))}
      </>
    );
  }

  const sheets: Record<string, (open: boolean, close: () => void) => ReactNode> = {
    dialog: (open, close) => (
      <Dialog open={open} onOpenChange={(next) => (next ? undefined : close())}>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Sheet</DialogTitle>
        </DialogContent>
      </Dialog>
    ),
    "side sheet": (open, close) => (
      <Sheet open={open} onOpenChange={(next) => (next ? undefined : close())}>
        <SheetContent aria-describedby={undefined}>
          <SheetTitle>Sheet</SheetTitle>
        </SheetContent>
      </Sheet>
    ),
    "workspace overlay": (open, close) => (
      <WorkspaceOverlay open={open} ariaLabel="Sheet" onClose={close}>
        <p>Inside</p>
      </WorkspaceOverlay>
    ),
    "bottom sheet": (open, close) => (
      <BottomSheet
        open={open}
        onOpenChange={(next) => (next ? undefined : close())}
        detents={[0.5, 1]}
      >
        <BottomSheetTitle>Sheet</BottomSheetTitle>
      </BottomSheet>
    ),
  };

  for (const [kind, draw] of Object.entries(sheets)) {
    it(`brings a ${kind} on screen when it opens with the page`, () => {
      touch(draw(true, () => {}));
      expectOnScreen("Sheet");
    });

    it(`brings a ${kind} on screen when it opens later`, () => {
      touch(<Opener>{draw}</Opener>);
      fireEvent.click(screen.getByRole("button", { name: "Open it" }));
      expectOnScreen("Sheet");
    });
  }

  it("readies no haptic on a sheet, whose detents play none", () => {
    const prepare = vi.fn();
    window.__mistyPrepareHaptics = prepare;
    try {
      touch(<Opener>{sheets["bottom sheet"]}</Opener>);
      fireEvent.click(screen.getByRole("button", { name: "Open it" }));
      const sheet = expectOnScreen("Sheet");
      fireEvent.pointerDown(sheet, {
        pointerId: 1,
        isPrimary: true,
        button: 0,
        pointerType: "touch",
      });
      expect(prepare).not.toHaveBeenCalled();
    } finally {
      delete window.__mistyPrepareHaptics;
    }
  });

  it("brings a dialog back on screen each time it opens again", async () => {
    touch(<Opener>{sheets.dialog}</Opener>);
    fireEvent.click(screen.getByRole("button", { name: "Open it" }));
    expectOnScreen("Sheet");
    fireEvent.keyDown(document.activeElement ?? document.body, {
      key: "Escape",
    });
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Sheet" })).toBeNull());
    fireEvent.click(screen.getByRole("button", { name: "Open it" }));
    expectOnScreen("Sheet");
  });

  it("leaves the palette's preview out on touch", () => {
    touch(
      <CommandPalette>
        <CommandPaletteSplit preview={<p>Preview of it</p>}>
          <div>Results</div>
        </CommandPaletteSplit>
      </CommandPalette>,
    );
    expect(screen.queryByText("Preview of it")).toBeNull();
    expect(screen.getByText("Results")).toBeTruthy();
  });

  it("opens a popover as a sheet", () => {
    touch(
      <Popover>
        <PopoverTrigger>Info</PopoverTrigger>
        <PopoverContent aria-label="Info">Facts</PopoverContent>
      </Popover>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Info" }));
    expect(screen.getByRole("dialog", { name: "Info" }).textContent).toContain("Facts");
  });
});

describe("controls on touch", () => {
  it("draws a tooltip's child alone", () => {
    touch(
      <Tooltip content="Adds a row">
        <button type="button">Add</button>
      </Tooltip>,
    );
    fireEvent.focus(screen.getByRole("button", { name: "Add" }));
    expect(document.querySelector("[data-slot=tooltip-content]")).toBeNull();
  });

  it("picks from a select's sheet and shows the pick in its field", () => {
    const change = vi.fn();
    function Field() {
      const [value, setValue] = useState("list");
      return (
        <OptionSelect
          aria-label="Layout"
          value={value}
          onValueChange={(next) => {
            change(next);
            setValue(next);
          }}
          options={[
            { value: "list", label: "List" },
            { value: "grid", label: "Grid" },
          ]}
        />
      );
    }
    touch(<Field />);
    const field = screen.getByRole("combobox", { name: "Layout" });
    expect(field.textContent).toContain("List");
    fireEvent.click(field);
    fireEvent.click(screen.getByRole("option", { name: "Grid" }));
    expect(change).toHaveBeenCalledWith("grid");
    expect(field.textContent).toContain("Grid");
  });

  it("puts a row's hover tools in its swipe row's trailing side", () => {
    touch(
      <SwipeRow trailing={[{ label: "Archive", onSelect: () => {} }]}>
        <div className="group/row">
          Row
          <RowTools reveal="hover">
            <IconButton label="Refresh">
              <Pencil />
            </IconButton>
          </RowTools>
        </div>
      </SwipeRow>,
    );
    const trailing = document.querySelector("[data-slot=swipe-row-trailing]");
    expect(trailing?.querySelector("[aria-label=Refresh]")).toBeTruthy();
    expect(trailing?.textContent).toContain("Archive");
  });

  it("keeps a swipe row's actions in reach and slides them open on focus", () => {
    const archive = vi.fn();
    touch(
      <SwipeRow trailing={[{ label: "Archive", onSelect: archive }]}>
        <div className="group/row">
          Row
          <RowTools reveal="hover">
            <IconButton label="Refresh">
              <Pencil />
            </IconButton>
          </RowTools>
        </div>
      </SwipeRow>,
    );
    const trailing = document.querySelector("[data-slot=swipe-row-trailing]") as HTMLElement;
    expect(trailing.hasAttribute("aria-hidden")).toBe(false);
    const action = screen.getByRole("button", { name: "Archive" });
    expect(action.getAttribute("tabindex")).not.toBe("-1");
    act(() => {
      screen.getByRole("button", { name: "Refresh" }).focus();
    });
    expect(document.querySelector("[data-slot=swipe-row]")?.getAttribute("data-open")).toBe(
      "trailing",
    );
    fireEvent.click(action);
    expect(archive).toHaveBeenCalledOnce();
  });

  it("keeps a disabled select shut even when its field says otherwise", () => {
    touch(
      <Select disabled value="a">
        <SelectTrigger aria-label="Kind" disabled={false}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="a" label="A" />
          <SelectItem value="b" label="B" />
        </SelectContent>
      </Select>,
    );
    const field = screen.getByRole("combobox", { name: "Kind" });
    expect((field as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(field);
    expect(screen.queryByRole("option", { name: "B" })).toBeNull();
  });

  it("searches a long select's sheet", () => {
    const names = [
      "Lisbon",
      "London",
      "Madrid",
      "Milan",
      "Oslo",
      "Paris",
      "Prague",
      "Rome",
      "Vienna",
    ];
    touch(
      <Select defaultValue="Rome">
        <SelectTrigger aria-label="City">
          <SelectValue />
        </SelectTrigger>
        <SelectContent aria-label="Cities">
          {names.map((name) => (
            <SelectItem key={name} value={name} label={name} />
          ))}
        </SelectContent>
      </Select>,
    );
    fireEvent.click(screen.getByRole("combobox", { name: "City" }));
    expect(screen.getAllByRole("option").length).toBe(names.length);
    fireEvent.change(screen.getByRole("textbox", { name: "Search cities" }), {
      target: { value: "lo" },
    });
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "London",
      "Oslo",
    ]);
  });

  it("wraps a list row in a swipe row only on touch", () => {
    const swipe = {
      trailing: [{ label: "Delete", tone: "danger" as const, onSelect: () => {} }],
    };
    const desktop = render(<ListRow label="Notes" onOpen={() => {}} swipe={swipe} />);
    expect(desktop.container.querySelector("[data-slot=swipe-row]")).toBeNull();
    desktop.unmount();
    touch(<ListRow label="Notes" onOpen={() => {}} swipe={swipe} />);
    expect(document.querySelector("[data-slot=swipe-row]")).toBeTruthy();
  });

  it("places notices above the tab bar or keyboard on touch", () => {
    touch(<NoticeViewport />);
    act(() => {
      notify({ message: "Saved a copy" });
    });
    const viewport = document.querySelector("[data-slot=notice-viewport]");
    expect(viewport?.hasAttribute("data-touch")).toBe(true);
    expect(viewport?.className).toContain("inset-x-3");
  });
});

describe("navigation on touch", () => {
  function page(key: string, next?: string): StackRoute {
    return {
      key,
      title: key,
      render: () => <Page name={key} next={next} />,
    };
  }

  function Page({ name, next }: { name: string; next?: string }) {
    const stack = useStack();
    return (
      <StackPage>
        <h2>{name}</h2>
        {next ? (
          <button type="button" onClick={() => stack?.push(page(next))}>
            Open {next}
          </button>
        ) : null}
        {stack?.canGoBack ? (
          <button type="button" onClick={() => stack.pop()}>
            Back from {name}
          </button>
        ) : null}
      </StackPage>
    );
  }

  it("pushes and pops pages, keeping the one under mounted and out of reach", () => {
    touch(<StackNavigator initialRoutes={[page("Spaces", "Harbor")]} label="Spaces" />);
    fireEvent.click(screen.getByRole("button", { name: "Open Harbor" }));
    expect(screen.getByRole("heading", { name: "Harbor" })).toBeTruthy();
    const layers = document.querySelectorAll("[data-slot=stack-layer]");
    expect(layers.length).toBe(2);
    expect(layers[0].hasAttribute("inert")).toBe(true);
    expect(layers[1].hasAttribute("data-top")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Back from Harbor" }));
    expect(document.querySelector("[data-slot=stack-layer][data-top] h2")?.textContent).toBe(
      "Spaces",
    );
  });

  it("pushes a page's end column with the page's own context, once", async () => {
    const Where = createContext("outside");
    const closed = vi.fn();
    function Column() {
      const stack = useStack();
      return (
        <>
          <p>Thread in {useContext(Where)}</p>
          <button type="button" onClick={() => stack?.pop()}>
            Close thread
          </button>
        </>
      );
    }
    function Chat() {
      const stack = useStack();
      return (
        <StackPage>
          <Where.Provider value="the chat">
            <FramedPage
              end={{
                id: "thread",
                label: "Thread",
                width: 360,
                touch: "push",
                onClose: closed,
                content: <Column />,
              }}
            >
              <button
                type="button"
                onClick={() => stack?.push({ key: "other", render: () => <p>Other page</p> })}
              >
                Open other
              </button>
            </FramedPage>
          </Where.Provider>
        </StackPage>
      );
    }
    touch(<StackNavigator initialRoutes={[{ key: "chat", render: () => <Chat /> }]} />);
    const top = () => document.querySelector("[data-slot=stack-layer][data-top]");
    expect(top()?.textContent).toContain("Thread in the chat");
    fireEvent.click(screen.getByRole("button", { name: "Close thread" }));
    await act(async () => {});
    expect(closed).toHaveBeenCalledOnce();
    expect(top()?.textContent).toContain("Open other");
    fireEvent.click(screen.getByRole("button", { name: "Open other" }));
    await act(async () => {});
    expect(top()?.textContent).toContain("Other page");
    expect(screen.queryByText("Thread in the chat")).toBeNull();
  });

  it("pops a tab's stack to its first page when its tab is pressed again", () => {
    touch(
      <TabBar label="Places">
        <TabBarItem value="spaces" label="Spaces" icon={Pencil}>
          <StackNavigator initialRoutes={[page("Spaces", "Harbor")]} />
        </TabBarItem>
        <TabBarItem value="you" label="You" icon={Trash2} count={2}>
          <p>Profile</p>
        </TabBarItem>
      </TabBar>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Open Harbor" }));
    expect(document.querySelectorAll("[data-slot=stack-layer]").length).toBe(2);
    fireEvent.click(screen.getByRole("tab", { name: "Spaces" }));
    expect(document.querySelector("[data-slot=stack-layer][data-top] h2")?.textContent).toBe(
      "Spaces",
    );
    fireEvent.click(screen.getByRole("tab", { name: /You/ }));
    expect(screen.getByRole("tab", { name: /You/ }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByText("Profile")).toBeTruthy();
  });

  it("switches tabs without a haptic, which marks only detents, thresholds and confirmations", () => {
    const played = vi.fn();
    window.__mistyHaptics = played;
    try {
      touch(
        <TabBar label="Places">
          <TabBarItem value="spaces" label="Spaces" icon={Pencil}>
            <p>Spaces list</p>
          </TabBarItem>
          <TabBarItem value="you" label="You" icon={Trash2}>
            <p>Profile</p>
          </TabBarItem>
        </TabBar>,
      );
      fireEvent.click(screen.getByRole("tab", { name: "You" }));
      expect(screen.getByRole("tab", { name: "You" }).getAttribute("aria-selected")).toBe("true");
      expect(played).not.toHaveBeenCalled();
    } finally {
      delete window.__mistyHaptics;
    }
  });
});
