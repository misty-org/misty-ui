import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  TerminalPaneBar,
  TerminalProjectActions,
  TerminalStart,
  TerminalWorkspaceBar,
} from "../src";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("offers a fresh private session alongside a previous project without opening either", () => {
  const start = vi.fn();
  const reconnect = vi.fn();
  render(
    <TerminalStart
      herdr
      busy={false}
      onStart={start}
      onOpenFolder={vi.fn()}
      reconnect={{ folder: "/project", onSelect: reconnect }}
    />,
  );
  expect(screen.getByText("/project")).toBeTruthy();
  expect(start).not.toHaveBeenCalled();
  expect(reconnect).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Reconnect" }));
  expect(reconnect).toHaveBeenCalledOnce();
  expect(start).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Start Herdr" }));
  expect(start).toHaveBeenCalledOnce();
});

it("keeps terminal workspace selection separate from the shell presentation", () => {
  const change = vi.fn();
  render(
    <TerminalWorkspaceBar value="herdr" onChange={change}>
      Local project
    </TerminalWorkspaceBar>,
  );
  expect(
    screen.getByRole("radio", { name: "Herdr" }).getAttribute("aria-checked"),
  ).toBe("true");
  expect(screen.getByText("Local project")).toBeTruthy();
  expect(change).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("radio", { name: "Shells" }));
  expect(change).toHaveBeenCalledExactlyOnceWith("shells");
});

it("offers only supported paired terminals and waits for a project action", () => {
  const shell = vi.fn();
  const herdr = vi.fn();
  const renderActions = (busy: boolean, supported: boolean) => (
    <TerminalProjectActions
      project="/one"
      busy={busy}
      onShell={shell}
      onHerdr={supported ? herdr : undefined}
    />
  );
  const view = render(renderActions(false, false));
  expect(screen.queryByRole("button", { name: "Start Herdr" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "New shell" }));
  expect(shell).toHaveBeenCalledOnce();
  view.rerender(renderActions(true, true));
  fireEvent.click(screen.getByRole("button", { name: "Start Herdr" }));
  expect(herdr).not.toHaveBeenCalled();
  view.rerender(renderActions(false, true));
  fireEvent.click(screen.getByRole("button", { name: "Start Herdr" }));
  expect(herdr).toHaveBeenCalledOnce();
  expect(shell).toHaveBeenCalledOnce();
});

it("keeps both destinations labeled and actionable in a narrow terminal pane", () => {
  let resize!: (width: number) => void;
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private callback: ResizeObserverCallback) {}
      observe(element: Element) {
        if (element.getAttribute("data-slot") === "terminal-workspace-bar")
          resize = (width) =>
            this.callback(
              [{ contentRect: { width } } as ResizeObserverEntry],
              this,
            );
      }
      unobserve() {}
      disconnect() {}
    },
  );
  const change = vi.fn();
  render(
    <TerminalWorkspaceBar
      value="herdr"
      onChange={change}
      onChooseComputer={vi.fn()}
    />,
  );
  act(() => resize(225));
  expect(
    screen
      .getByRole("button", { name: "Choose computer" })
      .getAttribute("data-size"),
  ).toBe("md");
  expect(
    screen
      .getByRole("radiogroup", { name: "Terminal workspace" })
      .getAttribute("data-size"),
  ).toBe("md");
  expect(
    screen.getByRole("radio", { name: "Herdr" }).getAttribute("aria-label"),
  ).toBe("Herdr");
  fireEvent.click(screen.getByRole("radio", { name: "Shells" }));
  expect(change).toHaveBeenCalledExactlyOnceWith("shells");
  act(() => resize(600));
  expect(screen.getByRole("radio", { name: "Herdr" }).textContent).toContain(
    "Herdr",
  );
});

it("keeps a single square rule and aligned marks through terminal focus and state changes", () => {
  const focus = vi.fn();
  const header = (state: "idle" | "working" | "blocked") => (
    <TerminalPaneBar
      title="Pane A"
      state={state}
      onFocusPane={focus}
      focused={state === "working"}
    />
  );
  const view = render(header("idle"));
  const mark = view.container.querySelector('[data-slot="terminal-pane-mark"]');
  expect(mark?.classList.contains("size-4")).toBe(true);
  expect(mark?.querySelector("svg")).toBeTruthy();
  const bar = view.container.querySelector("[data-terminal-pane-bar]");
  expect(bar?.className).not.toMatch(/rounded|border/);
  expect(bar?.nextElementSibling?.classList.contains("h-px")).toBe(true);
  expect(
    view.container.querySelectorAll('[data-orientation="horizontal"]'),
  ).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", { name: "Focus Pane A" }));
  expect(focus).toHaveBeenCalledOnce();
  for (const state of ["working", "blocked"] as const) {
    view.rerender(header(state));
    expect(
      view.container.querySelector('[data-slot="terminal-pane-mark"]'),
    ).toBe(mark);
    expect(
      mark
        ?.querySelector('[data-slot="state-mark"]')
        ?.getAttribute("data-state"),
    ).toBe(state === "working" ? "working" : "waiting");
    expect(
      screen
        .getByRole("button", { name: "Focus Pane A" })
        .getAttribute("data-size"),
    ).toBe("md");
  }
});
