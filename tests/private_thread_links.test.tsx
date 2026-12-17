import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { PrivateThreadLinksDialog, TooltipProvider } from "../src";

afterEach(cleanup);
function picker(busy = false, failed = false) {
  const action = vi.fn();
  render(
    <TooltipProvider>
      <PrivateThreadLinksDialog
        title="Private threads for issue #12"
        busy={busy}
        failed={failed}
        linked={[{ id: "linked", label: "Review", detail: "Ada" }]}
        available={[{ id: "other", label: "Review", detail: "Gina" }]}
        onClose={vi.fn()}
        onReload={vi.fn()}
        onAction={action}
      />
    </TooltipProvider>,
  );
  return action;
}
it("dispatches distinct identities when thread titles repeat", () => {
  const action = picker();
  fireEvent.click(screen.getByRole("button", { name: "Link Review in Gina" }));
  fireEvent.click(screen.getByRole("button", { name: "Open Review in Ada" }));
  fireEvent.click(screen.getByRole("button", { name: "Unlink Review in Ada" }));
  expect(action.mock.calls).toEqual([
    [{ kind: "link", id: "other" }],
    [{ kind: "open", id: "linked" }],
    [{ kind: "unlink", id: "linked" }],
  ]);
});
it("guards against duplicate submissions while a request is in flight", () => {
  const action = picker(true);
  for (const name of [
    "Link Review in Gina",
    "Unlink Review in Ada",
    "Open Review in Ada",
  ])
    fireEvent.click(screen.getByRole("button", { name }));
  expect(action).not.toHaveBeenCalled();
});
it("removes old thread names while access cannot be verified", () => {
  picker(false, true);
  expect(screen.queryByText("Ada")).toBeNull();
  expect(screen.queryByText("Gina")).toBeNull();
  expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
});
