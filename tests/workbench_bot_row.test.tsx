import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { WorkbenchBotGroup, WorkbenchBotRow } from "../src/navigation/bots/WorkbenchBotRow";
import { formatShortTimeAgo } from "../src/navigation/bots/short_time_ago";
afterEach(cleanup);
it("keeps read state visible while a different thread works and separates activation from folding", () => {
  const fold = vi.fn(),
    open = vi.fn();
  render(
    <WorkbenchBotGroup name="Milo" expanded onToggle={fold}>
      <button onClick={open}>
        <WorkbenchBotRow
          avatar={<span />}
          name="Milo"
          line="Review changes"
          working
          unread
          updatedAt={Date.now() - 350000}
        />
      </button>
    </WorkbenchBotGroup>,
  );
  expect(screen.getByText("5m")).toBeTruthy();
  expect(screen.getByRole("img", { name: "Working" })).toBeTruthy();
  expect(screen.getByRole("img", { name: "Unread" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Collapse threads for Milo" }));
  expect(fold).toHaveBeenCalledOnce();
  expect(open).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Review changes"));
  expect(open).toHaveBeenCalledOnce();
});
it("keeps Orca's compact time boundaries", () => {
  expect([0, 60000, 3600000, 86400000].map((age) => formatShortTimeAgo(0, age))).toEqual([
    "now",
    "1m",
    "1h",
    "1d",
  ]);
});
