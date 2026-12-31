import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, it, expect, vi } from "vitest";
import { SnapShotAccess } from "./SnapShotAccess";
afterEach(cleanup);
it("requests permission only on explicit action and rechecks on return", async () => {
  const check = vi
    .fn()
    .mockResolvedValueOnce(false)
    .mockResolvedValueOnce(true);
  const request = vi.fn().mockResolvedValue(undefined);
  render(<SnapShotAccess check={check} request={request} />);
  fireEvent.focus(window);
  expect(check).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Check access" }));
  const open = await screen.findByRole("button", {
    name: "Open System Settings",
  });
  expect(request).not.toHaveBeenCalled();
  fireEvent.click(open);
  await waitFor(() => expect(request).toHaveBeenCalledTimes(1));
  fireEvent.focus(window);
  await screen.findByText("Access granted");
  fireEvent.focus(window);
  expect(check).toHaveBeenCalledTimes(2);
});
it("keeps a failed check retryable and hides native diagnostics", async () => {
  const check = vi
    .fn()
    .mockRejectedValueOnce(Error("private data"))
    .mockResolvedValueOnce(true);
  const request = vi.fn();
  render(<SnapShotAccess check={check} request={request} />);
  fireEvent.click(screen.getByRole("button", { name: "Check access" }));
  await screen.findByText("Couldn’t check access");
  expect(screen.queryByText(/private data/)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Check again" }));
  await screen.findByText("Access granted");
  expect(request).not.toHaveBeenCalled();
});
