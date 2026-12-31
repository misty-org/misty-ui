import {
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach,expect,it,vi } from "vitest";
import { TerminalPaneBar } from "../desktop/src";

afterEach(cleanup);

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
