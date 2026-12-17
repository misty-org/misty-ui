import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, it, expect, vi } from "vitest";
import { TooltipProvider } from "../overlays/Tooltip";
import { RecentThreadSwitcher } from "./RecentThreadSwitcher";
afterEach(cleanup);

it("previews the highlighted thread without changing the active thread", async () => {
  const onChoose = vi.fn();
  const onCancel = vi.fn();
  const rows = [
    {
      id: "one",
      title: "Active",
      working: false,
      unread: false,
      current: true,
    },
    {
      id: "two",
      title: "Waiting",
      working: true,
      unread: false,
      current: false,
    },
    {
      id: "three",
      title: "Review",
      working: false,
      unread: true,
      current: false,
    },
  ];
  const view = (highlight: number) => (
    <TooltipProvider>
      <RecentThreadSwitcher
        rows={rows}
        highlight={highlight}
        onChoose={onChoose}
        onCancel={onCancel}
      />
    </TooltipProvider>
  );
  const result = render(view(1));
  await waitFor(() =>
    expect(document.activeElement?.hasAttribute("data-recent-threads")).toBe(
      true,
    ),
  );
  expect(screen.getByRole("heading", { name: "Recent threads" })).toBeTruthy();
  expect(screen.getByText("Current thread")).toBeTruthy();
  expect(screen.getByRole("status").textContent).toBe("Waiting");
  result.rerender(view(2));
  expect(screen.getByRole("status").textContent).toBe("Review");
  expect(onChoose).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: /Review/ }));
  expect(onChoose).toHaveBeenCalledExactlyOnceWith(2);
  expect(onCancel).not.toHaveBeenCalled();
});
