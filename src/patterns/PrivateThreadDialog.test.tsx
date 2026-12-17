import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { PrivateThreadDialog } from "./PrivateThreadDialog";
afterEach(cleanup);
const props = () => ({
  text: "",
  busy: false,
  agent: "Ada",
  engine: "Codex",
  project: "Atlas",
  onChange: vi.fn(),
  onClose: vi.fn(),
  onAccept: vi.fn(),
  onStop: vi.fn(),
});
const button = (name: string) => screen.getByRole("button", { name });
it("identifies the local computer and requests a non-empty unsent prompt", () => {
  const input = props();
  const { rerender } = render(
    <PrivateThreadDialog action="draft" {...input} />,
  );
  expect(screen.getByText(/Atlas with Ada/)).toBeTruthy();
  expect(screen.getByText(/this computer/)).toBeTruthy();
  fireEvent.click(button("Place draft"));
  expect(input.onAccept).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("Unsent prompt"), {
    target: { value: "Help" },
  });
  expect(input.onChange).toHaveBeenCalledWith("Help");
  rerender(<PrivateThreadDialog action="draft" {...input} text="Help" />);
  fireEvent.click(button("Place draft"));
  expect(input.onAccept).toHaveBeenCalledOnce();
});
it("renders preview as plain text and supports cancellation before and during generation", async () => {
  const input = { ...props(), preview: "<img src=external>\nHistory" };
  const { rerender } = render(
    <PrivateThreadDialog action="suggest" {...input} />,
  );
  await waitFor(() => expect(document.activeElement).toBe(button("Cancel")));
  expect(screen.getByText(/provider may receive/)).toBeTruthy();
  expect(screen.getByText(/img src=external/).textContent).toBe(input.preview);
  expect(screen.queryByRole("img")).toBeNull();
  expect(
    fireEvent.keyDown(button("Generate title"), { key: "Enter", repeat: true }),
  ).toBe(false);
  fireEvent.click(button("Cancel"));
  expect(input.onClose).toHaveBeenCalledOnce();
  fireEvent.click(button("Generate title"));
  expect(input.onAccept).toHaveBeenCalledOnce();
  rerender(<PrivateThreadDialog action="suggest" {...input} busy />);
  fireEvent.click(button("Generate title"));
  expect(input.onAccept).toHaveBeenCalledOnce();
  fireEvent.click(button("Stop"));
  expect(input.onStop).toHaveBeenCalledOnce();
});
it("preserves an editable title and requires an explicit save", () => {
  const input = { ...props(), text: "First title" };
  render(
    <PrivateThreadDialog action="rename" {...input} error="Review again" />,
  );
  expect(screen.getByRole("alert").textContent).toBe("Review again");
  fireEvent.change(screen.getByLabelText("Thread title"), {
    target: { value: "Second title" },
  });
  expect(input.onChange).toHaveBeenCalledWith("Second title");
  expect(input.onAccept).not.toHaveBeenCalled();
  fireEvent.click(button("Save title"));
  expect(input.onAccept).toHaveBeenCalledOnce();
});
