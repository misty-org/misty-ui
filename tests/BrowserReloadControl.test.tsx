import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { BrowserReloadControl } from "../desktop/src/patterns/BrowserReloadControl";

afterEach(cleanup);
function controls() {
  return {
    showStop: false,
    disabled: false,
    onStop: vi.fn(),
    onReload: vi.fn(),
    onHardReload: vi.fn(),
  };
}

it("keeps click, Enter and Space on the primary action and offers an explicit hard reload", async () => {
  const props = controls();
  render(<BrowserReloadControl {...props} />);
  const button = screen.getByRole("button", { name: "Reload" });
  fireEvent.pointerDown(button, { button: 0, pointerType: "mouse" });
  fireEvent.click(button);
  fireEvent.keyDown(button, { key: "Enter" });
  fireEvent.keyDown(button, { key: " " });
  fireEvent.keyDown(button, { key: "Enter", repeat: true });
  expect(props.onReload).toHaveBeenCalledTimes(3);
  expect(screen.queryByRole("menu")).toBeNull();
  fireEvent.contextMenu(button);
  fireEvent.click(await screen.findByRole("menuitem", { name: /Hard reload/ }));
  expect(props.onHardReload).toHaveBeenCalledOnce();
  expect(props.onReload).toHaveBeenCalledTimes(3);
  expect(props.onStop).not.toHaveBeenCalled();
});

it("reserves Stop for the primary button while explicit menu actions reload", async () => {
  const props = controls();
  render(<BrowserReloadControl {...props} showStop />);
  const button = screen.getByRole("button", { name: "Stop loading" });
  fireEvent.click(button);
  fireEvent.keyDown(button, { key: "ArrowDown" });
  fireEvent.click(await screen.findByRole("menuitem", { name: "Reload" }));
  expect(props.onStop).toHaveBeenCalledOnce();
  expect(props.onReload).toHaveBeenCalledOnce();
  expect(props.onHardReload).not.toHaveBeenCalled();
});

it("never offers a bypass on a locked or unsupported tab", () => {
  const props = controls();
  const view = render(<BrowserReloadControl {...props} disabled />);
  fireEvent.contextMenu(screen.getByRole("button"));
  expect(screen.queryByRole("menu")).toBeNull();
  view.rerender(<BrowserReloadControl {...props} onHardReload={undefined} />);
  fireEvent.contextMenu(screen.getByRole("button"));
  expect(screen.queryByRole("menu")).toBeNull();
  fireEvent.click(screen.getByRole("button"));
  expect(props.onReload).toHaveBeenCalledOnce();
});
