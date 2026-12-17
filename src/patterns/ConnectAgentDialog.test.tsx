// Access selection cases adapted from T3 Code ConnectAgentSurface.logic.test.ts.
// MIT © 2026 T3 Tools Inc. See NOTICE.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  ConnectAgentDialog,
  resolveMcpAccess,
  type ConnectAgentDialogProps,
} from "./ConnectAgentDialog";

const scroll = HTMLElement.prototype.scrollIntoView;
afterEach(() => {
  cleanup();
  HTMLElement.prototype.scrollIntoView = scroll;
});
function props(): ConnectAgentDialogProps {
  return {
    account: "me@misty.test",
    server: "https://api.misty.test",
    spaces: [
      { id: "a", name: "First" },
      { id: "b", name: "Second" },
    ],
    review: {
      origin: "http://localhost:123",
      name: "Local",
      spaceId: "",
      ceiling: "read-write",
      expiresAt: Date.now() + 120000,
    },
    onDecision: vi.fn(),
    onLookup: vi.fn(),
    onClose: vi.fn(),
    busy: false,
  };
}
it("defaults to read only and never exceeds the requested ceiling", () => {
  expect(resolveMcpAccess(null, "read-write")).toBe("read-only");
  expect(resolveMcpAccess("read-write", "read-only")).toBe("read-only");
  expect(resolveMcpAccess("read-write", "read-write")).toBe("read-write");
});
it("requires a Space and clears write access after a Space change", async () => {
  HTMLElement.prototype.scrollIntoView = vi.fn();
  const p = props();
  render(<ConnectAgentDialog {...p} />);
  const read = () =>
    screen.getByRole("button", {
      name: "Approve read only",
    }) as HTMLButtonElement;
  expect(read().disabled).toBe(true);
  async function select(label: string, value: string) {
    const trigger = screen.getByLabelText(label);
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    const option = await screen.findByRole("option", { name: value });
    fireEvent.click(option);
  }
  await select("Space", "First");
  expect(read().disabled).toBe(false);
  await select("Access", "Read and write");
  expect(
    screen.getByRole("button", { name: "Approve read and write" }),
  ).toBeTruthy();
  await select("Space", "Second");
  fireEvent.click(read());
  expect(p.onDecision).toHaveBeenCalledWith({
    action: "approve",
    spaceId: "b",
    access: "read-only",
  });
});
it("prevents approval after the review expires", () => {
  const p = props();
  render(
    <ConnectAgentDialog
      {...p}
      review={{ ...p.review!, spaceId: "a", expiresAt: Date.now() - 10000 }}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Approve read only" }));
  expect(p.onDecision).not.toHaveBeenCalled();
  expect(screen.getByText(/request expired/)).toBeTruthy();
});
