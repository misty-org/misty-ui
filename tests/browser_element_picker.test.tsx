import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { BrowserElementPicker } from "../src/patterns/BrowserElementPicker";

afterEach(cleanup);
const selector = "body > :nth-child(5)";
it("keeps a private note until explicit copy, with an escape hatch", async () => {
  const actions = {
    onCopy: vi.fn().mockResolvedValue(undefined),
    onCancel: vi.fn(),
  };
  const view = render(<BrowserElementPicker {...actions} mode="annotate" />);
  expect(screen.queryByRole("textbox")).toBeNull();
  view.rerender(
    <BrowserElementPicker {...actions} mode="annotate" selector={selector} />,
  );
  const note = screen.getByLabelText("Element note");
  const copy = screen.getByRole<HTMLButtonElement>("button", {
    name: "Copy note and selector",
  });
  expect(copy.disabled).toBe(true);
  fireEvent.change(note, { target: { value: " Move the icon " } });
  expect(actions.onCopy).not.toHaveBeenCalled();
  fireEvent.click(copy);
  expect(actions.onCopy).toHaveBeenCalledExactlyOnceWith("Move the icon");
  fireEvent.keyDown(note, { key: "Escape" });
  expect(actions.onCancel).toHaveBeenCalledOnce();
});
it("only shows the structural selector for a simple grab", () => {
  render(
    <BrowserElementPicker
      mode="copy"
      selector={selector}
      onCancel={vi.fn()}
      onCopy={vi.fn()}
    />,
  );
  expect(screen.getByText(selector)).toBeDefined();
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(screen.getByRole("button", { name: "Copy selector" })).toBeDefined();
});

it("renders and triggers Send to chat when onSendToChat is provided", async () => {
  const onCopy = vi.fn().mockResolvedValue(undefined);
  const onSendToChat = vi.fn().mockResolvedValue(undefined);
  render(
    <BrowserElementPicker
      mode="annotate"
      selector={selector}
      onCopy={onCopy}
      onSendToChat={onSendToChat}
      onCancel={vi.fn()}
    />,
  );
  const sendBtn = screen.getByRole<HTMLButtonElement>("button", { name: "Send to chat" });
  expect(sendBtn.disabled).toBe(true);
  fireEvent.change(screen.getByLabelText("Element note"), {
    target: { value: "  Fix padding  " },
  });
  expect(sendBtn.disabled).toBe(false);
  fireEvent.click(sendBtn);
  expect(onSendToChat).toHaveBeenCalledExactlyOnceWith("Fix padding");
  expect(onCopy).not.toHaveBeenCalled();
});
