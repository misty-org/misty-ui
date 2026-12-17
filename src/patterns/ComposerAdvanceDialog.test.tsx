import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  ComposerAdvanceDialog,
  ComposerDeviceDialog,
} from "./ComposerAdvanceDialog";
afterEach(cleanup);
const button = (name: string) => screen.getByRole("button", { name });
const review = () => ({
  busy: false,
  engine: "Codex",
  onClose: vi.fn(),
  onConfirm: vi.fn(),
});
it("displays the exact draft as text and blocks repeated Enter or pending sends", async () => {
  const props = {
    ...review(),
    agent: "Ada",
    mode: "Supervised",
    first: false,
    destination: "Fix tests",
    prompt: "<img alt=external>",
  };
  const view = render(<ComposerAdvanceDialog {...props} />);
  await waitFor(() => expect(document.activeElement).toBe(button("Cancel")));
  expect(screen.getByText(props.prompt)).toBeTruthy();
  expect(screen.queryByRole("img")).toBeNull();
  expect(screen.getByText(/Then open “Fix tests”/)).toBeTruthy();
  expect(
    fireEvent.keyDown(button("Send and switch"), {
      key: "Enter",
      repeat: true,
    }),
  ).toBe(false);
  expect(props.onConfirm).not.toHaveBeenCalled();
  fireEvent.click(button("Send and switch"));
  view.rerender(<ComposerAdvanceDialog {...props} busy />);
  fireEvent.click(button("Send and switch"));
  expect(props.onConfirm).toHaveBeenCalledTimes(1);
});
it("states device choice scope and lets the user back out before changing it", async () => {
  const props = review();
  render(<ComposerDeviceDialog {...props} from="Laptop" to="Office desktop" />);
  await waitFor(() => expect(document.activeElement).toBe(button("Cancel")));
  expect(screen.getByText("Laptop")).toBeTruthy();
  expect(screen.getByText("Office desktop")).toBeTruthy();
  expect(screen.getByText(/every thread here/)).toBeTruthy();
  fireEvent.click(button("Cancel"));
  expect(props.onClose).toHaveBeenCalledTimes(1);
  expect(props.onConfirm).not.toHaveBeenCalled();
});
