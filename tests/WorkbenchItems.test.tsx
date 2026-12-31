import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { WorkbenchItems, type WorkbenchItem } from "../desktop/src/navigation/workbench/WorkbenchItems";
import { getPageNumbers } from "../desktop/src/navigation/workbench/pageNumbers";
afterEach(cleanup);
function demo(onOpen = vi.fn()) {
  const items: WorkbenchItem[] = [
    {
      id: "1",
      name: "Repo 10",
      status: "Enabled",
      timestamp: 20,
      onOpen,
      keywords: "review request",
      facets: { Computer: "Main" },
    },
    {
      id: "2",
      name: "Repo 2",
      status: "Paused",
      timestamp: 1,
      details: () => <span>Private details</span>,
      facets: { Computer: "Laptop" },
    },
  ];
  render(
    <WorkbenchItems label="schedules" rows={items} empty="No schedules" dateHeading="Last run" />,
  );
}
const button = (name: string) => screen.getByRole("button", { name });
it("filters by facets, expands details and clears the filter", async () => {
  demo();
  fireEvent.keyDown(button("Filters"), { key: "Enter" });
  fireEvent.click(await screen.findByRole("menuitemradio", { name: "Laptop" }));
  await waitFor(() => expect(screen.queryByText("Repo 10")).toBeNull());
  fireEvent.click(button("Repo 2, Paused"));
  expect(screen.getByText("Private details")).toBeTruthy();
  fireEvent.click(button("Clear filters"));
  expect(screen.getByText("Repo 10")).toBeTruthy();
});
it("matches multiple words, guards against oversized pastes and ignores composing Enter", () => {
  const open = vi.fn();
  demo(open);
  const input = screen.getByLabelText("Search schedules");
  fireEvent.change(input, { target: { value: "é".repeat(1025) } });
  expect(screen.getByText(/exceeds/)).toBeTruthy();
  fireEvent.change(input, { target: { value: "request REPO" } });
  expect(screen.queryByText("Repo 2")).toBeNull();
  fireEvent.keyDown(input, { key: "Enter", isComposing: true });
  expect(open).not.toHaveBeenCalled();
  fireEvent.keyDown(input, { key: "Enter" });
  expect(open).toHaveBeenCalledOnce();
});
it("supports natural and time order, keyboard navigation and condensed page ranges", () => {
  demo();
  const input = screen.getByLabelText("Search schedules");
  fireEvent.click(button("Sort by Name"));
  fireEvent.keyDown(input, { key: "ArrowDown" });
  expect(document.activeElement).toBe(button("Repo 2, Paused"));
  fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
  expect(document.activeElement).toBe(button("Repo 10, Enabled"));
  fireEvent.click(button("Sort by Last run"));
  expect(screen.getAllByText(/^Repo/)[0]?.textContent).toBe("Repo 10");
  fireEvent.click(button("Sort by Last run"));
  expect(screen.getAllByText(/^Repo/)[0]?.textContent).toBe("Repo 2");
  expect(getPageNumbers(6, 14)).toEqual([0, "ellipsis", 4, 5, 6, 7, 8, "ellipsis", 13]);
});
