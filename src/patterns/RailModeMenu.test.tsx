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
import { AppRail } from "../navigation/AppRail";
import { TooltipProvider } from "../overlays/Tooltip";
import { RailModeMenu, type RailModeMenuProps } from "./RailModeMenu";

afterEach(cleanup);
function Fixture() {
  const [mode, setMode] = useState<RailModeMenuProps["mode"]>("workbench");
  return (
    <TooltipProvider delayDuration={1}>
      <AppRail
        side="left"
        start={<RailModeMenu side="left" mode={mode} onModeChange={setMode} />}
        pinned={["chat"]}
        onPinnedChange={vi.fn()}
        items={[{ id: "chat", label: "Chat", icon: "C", onSelect: vi.fn() }]}
      />
    </TooltipProvider>
  );
}
const trigger = () =>
  screen.getByRole("button", { name: /Switch mode, currently/ });
const key = (target: HTMLElement, key: string) =>
  fireEvent.keyDown(target, { key });
function idle(button: HTMLElement, label: string) {
  expect(button.getAttribute("aria-label")).toBe(
    "Switch mode, currently " + label,
  );
  expect(button.getAttribute("aria-expanded")).toBe("false");
  expect(button.hasAttribute("aria-pressed")).toBe(false);
  expect(button.hasAttribute("aria-current")).toBe(false);
  expect(button.hasAttribute("data-mode-dismissed")).toBe(true);
  expect(screen.queryByRole("tooltip")).toBeNull();
}

it("retains keyboard access without announcing a hovered trigger after Escape and keyboard selection", async () => {
  render(<Fixture />);
  const button = trigger();
  // jsdom loses keyboard modality after Radix dispatches a synthetic selection
  // click. Force keyboard focus so even a returning trigger would ask for a hint.
  const matches = button.matches.bind(button);
  vi.spyOn(button, "matches").mockImplementation(
    (selector) => selector === ":focus-visible" || matches(selector),
  );
  act(() => button.focus());
  expect(screen.getByRole("tooltip").textContent).toBe("Switch mode");
  key(button, "Enter");
  const current = await screen.findByRole("menuitemradio", {
    name: "Studio",
  });
  expect(button.getAttribute("aria-expanded")).toBe("true");
  expect(current.getAttribute("aria-checked")).toBe("true");
  key(current, "Escape");
  await waitFor(() => expect(document.activeElement).toBe(button));
  idle(button, "Studio");
  key(button, " ");
  key(await screen.findByRole("menuitemradio", { name: "Chat" }), "Enter");
  await waitFor(() => expect(document.activeElement).toBe(button));
  idle(button, "Chat");
  key(button, "ArrowDown");
  expect(document.activeElement).toBe(
    screen.getByRole("button", { name: "Chat" }),
  );
  key(document.activeElement as HTMLElement, "ArrowUp");
  expect(document.activeElement).toBe(button);
  expect(button.hasAttribute("data-mode-dismissed")).toBe(false);
  expect((await screen.findByRole("tooltip")).textContent).toBe("Switch mode");
});
it("drops a pointer selection and permits a fresh hover", async () => {
  render(<Fixture />);
  const button = trigger();
  fireEvent.pointerDown(button, {
    button: 0,
    ctrlKey: false,
    pointerType: "mouse",
  });
  const terminal = await screen.findByRole("menuitemradio", {
    name: "Shell",
  });
  fireEvent.pointerUp(terminal);
  fireEvent.click(terminal);
  await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  idle(button, "Shell");
  fireEvent.pointerEnter(button, { pointerType: "mouse" });
  fireEvent.pointerMove(button, { pointerType: "mouse" });
  expect((await screen.findByRole("tooltip")).textContent).toBe("Switch mode");
  fireEvent.pointerLeave(button, { pointerType: "mouse" });
  expect(screen.queryByRole("tooltip")).toBeNull();
});
it("dismisses a pending tooltip or open menu on an external mode change, including on the right rail", async () => {
  const change = vi.fn();
  const view = (mode: RailModeMenuProps["mode"]) => (
    <TooltipProvider delayDuration={2}>
      <RailModeMenu side="right" mode={mode} onModeChange={change} />
    </TooltipProvider>
  );
  const panel = render(view("workbench"));
  const button = trigger();
  fireEvent.pointerMove(button, { pointerType: "mouse" });
  panel.rerender(view("terminal"));
  fireEvent.pointerMove(button, { pointerType: "mouse", clientX: 21 });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 15));
  });
  idle(button, "Shell");
  key(button, "Enter");
  await screen.findByRole("menuitemradio", { name: "Shell" });
  panel.rerender(view("humans"));
  await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  idle(button, "Chat");
  expect(change).not.toHaveBeenCalled();
});
