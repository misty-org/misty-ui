import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { WorkflowBranches } from "./WorkflowBranches";
afterEach(cleanup);

it("offers alternate navigation only to siblings and separates a reviewed stop", () => {
  const onOpen = vi.fn(),
    onStop = vi.fn(),
    onRefresh = vi.fn();
  const members = [1, 2].map((branch) => ({
    branch,
    title: branch === 1 ? "Plan" : "Draft",
    count: 2,
    current: branch === 1,
    waiting: branch === 2,
    cancelled: false,
  }));
  const props = { title: "Compare", members, onOpen, onRefresh };
  const view = render(<WorkflowBranches {...props} onStop={onStop} pending={false} />);
  fireEvent.click(screen.getByText("Plan"));
  expect(onOpen).not.toHaveBeenCalled();
  const draft = screen.getByRole("button", { name: /Draft/ });
  fireEvent.click(draft);
  fireEvent.keyDown(draft, { key: "Enter", ctrlKey: true, metaKey: true });
  fireEvent.keyDown(draft, { key: "Enter", ctrlKey: true, metaKey: true, repeat: true });
  expect(onOpen.mock.calls).toEqual([
    [2, false],
    [2, true],
  ]);
  expect(screen.getByText(/Needs review/)).toBeTruthy();
  expect(onStop).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Stop current turn" }));
  expect(onStop).toHaveBeenCalledTimes(1);
  view.rerender(<WorkflowBranches {...props} pending />);
  expect(screen.queryByRole("button", { name: /Draft/ })).toBeNull();
  expect(screen.queryByRole("button", { name: /Stop/ })).toBeNull();
});
