import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { QuitDialog } from "../desktop/src";

afterEach(cleanup);

it("allows Escape to cancel without stopping or hiding Misty", () => {
  const actions = { onCancel: vi.fn(), onHide: vi.fn(), onStop: vi.fn() };
  render(<QuitDialog busy={false} {...actions} />);
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
  expect(actions.onCancel).toHaveBeenCalledTimes(1);
  expect(actions.onStop).not.toHaveBeenCalled();
  expect(actions.onHide).not.toHaveBeenCalled();
});

it("prevents a second choice during shutdown", () => {
  const action = vi.fn();
  render(<QuitDialog busy onCancel={action} onHide={action} onStop={action} />);
  for (const button of screen.getAllByRole("button")) fireEvent.click(button);
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
  expect(action).not.toHaveBeenCalled();
});
