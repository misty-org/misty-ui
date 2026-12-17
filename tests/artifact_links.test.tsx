import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "../src/overlays/Tooltip";
import {
  ArtifactPublishedLink,
  formatArtifactExpiry,
} from "../src/patterns/collection/ArtifactPublishedLink";

beforeEach(() => {
  if (!Element.prototype.scrollIntoView)
    Element.prototype.scrollIntoView = () => {};
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
const button = (name: string) => screen.getByRole("button", { name });
const edit = async (name: string) => {
  fireEvent.click(button("Edit expiration for @lee"));
  fireEvent.keyDown(screen.getByRole("combobox", { name: "Link expires" }), {
    key: "ArrowDown",
  });
  fireEvent.click(await screen.findByRole("option", { name }));
};
function show(change = vi.fn(), copy = vi.fn()) {
  const revoke = vi.fn();
  const view = render(
    <TooltipProvider>
      <ArtifactPublishedLink
        access="Version 3"
        label="@lee"
        expiresAt="2042-12-01T00:00:00Z"
        onCopy={copy}
        onChangeExpiry={change}
        onRevoke={revoke}
      />
    </TooltipProvider>,
  );
  return { ...view, change, copy, revoke };
}
it("shows unknown dates and distinguishes expiration from indefinite access", () => {
  expect(formatArtifactExpiry(null)).toBe("No expiration");
  expect(formatArtifactExpiry("oops")).toBe("Expiration unknown");
  expect(
    formatArtifactExpiry(
      "2025-10-10T00:00:00Z",
      Date.parse("2025-10-10T00:00:00Z"),
    ),
  ).toBe("Link expired");
  expect(formatArtifactExpiry("2040-10-10T00:00:00Z", 0)).toMatch(/^Expires /);
});
it("copies explicitly with transient feedback and independent access actions", async () => {
  vi.useFakeTimers();
  const { copy, change, revoke } = show();
  expect(copy).not.toHaveBeenCalled();
  await act(async () => {
    fireEvent.click(button("Copy private link for @lee"));
  });
  expect(copy).toHaveBeenCalledOnce();
  expect(button("Private link copied")).toBeTruthy();
  act(() => vi.advanceTimersByTime(1500));
  expect(button("Copy private link for @lee")).toBeTruthy();
  expect(change).not.toHaveBeenCalled();
  expect(revoke).not.toHaveBeenCalled();
  fireEvent.click(button("Revoke"));
  expect(revoke).toHaveBeenCalledOnce();
  expect(screen.queryByRole("dialog")).toBeNull();
});
it.each([
  ["1 hour", 3600],
  ["1 day", 86400],
  ["7 days", 604800],
  ["30 days", 2592000],
  ["No expiration", 0],
] as const)("saves %s only after confirmation", async (label, ttl) => {
  const { change } = show();
  await edit(label);
  expect(change).not.toHaveBeenCalled();
  fireEvent.click(button(ttl === 0 ? "Remove expiration" : "Save expiration"));
  expect(change).toHaveBeenCalledWith(ttl);
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});
it("cancels a change and leaves an uncertain result unconfirmed without replay", async () => {
  const { change } = show(vi.fn().mockRejectedValue(new Error("sensitive")));
  await edit("1 day");
  fireEvent.click(button("Cancel"));
  expect(change).not.toHaveBeenCalled();
  await edit("30 days");
  fireEvent.click(button("Save expiration"));
  await screen.findByText(/Couldn’t confirm the change/);
  expect(document.body.textContent).not.toContain("sensitive");
  expect(button("Save expiration").hasAttribute("disabled")).toBe(true);
  expect(change).toHaveBeenCalledOnce();
});
