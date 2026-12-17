import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AutomationRunHistory } from "./AutomationRunHistory";
afterEach(cleanup);

it("requests one more page near the end and keeps keyboard navigation across pages", () => {
  const load = vi.fn();
  const first = {
    id: "one",
    automatic: true,
    at: "2026-12-14T12:00:00Z",
    result: "Reply",
    onOpen: vi.fn(),
  };
  const props = {
    expanded: true,
    onToggle: vi.fn(),
    onRefresh: vi.fn(),
    runs: [first],
    onLoadMore: load,
  };
  const view = render(<AutomationRunHistory {...props} />);
  const list = screen.getByRole("list");
  Object.defineProperties(list, {
    clientHeight: { value: 200 },
    scrollHeight: { value: 1300 },
  });
  vi.spyOn(list.firstElementChild!, "getBoundingClientRect").mockReturnValue({
    height: 42,
  } as DOMRect);
  fireEvent.scroll(list);
  expect(load).not.toHaveBeenCalled();
  list.scrollTop = 1000;
  fireEvent.scroll(list);
  fireEvent.scroll(list);
  expect(load).toHaveBeenCalledOnce();
  view.rerender(<AutomationRunHistory {...props} loadingMore />);
  fireEvent.click(screen.getByText("Load older runs"));
  expect(load).toHaveBeenCalledOnce();
  view.rerender(
    <AutomationRunHistory
      {...props}
      runs={[first, { ...first, id: "two", result: "Older" }]}
      onLoadMore={undefined}
    />,
  );
  const [a, b] = screen.getAllByRole("button", { name: /Open thread/ });
  fireEvent.keyDown(a!, { key: "ArrowDown" });
  expect(document.activeElement).toBe(b);
  expect(screen.queryByText("Load older runs")).toBeNull();
});
