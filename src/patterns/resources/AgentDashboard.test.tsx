import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AgentDashboard, type DashboardAgent } from "./AgentDashboard";
import { ResourceManager } from "./ResourceManager";

afterEach(cleanup);
function open(blocked = false) {
  const onOpen = vi.fn(),
    onRefresh = vi.fn(),
    onMore = vi.fn(),
    onClose = vi.fn();
  const cards: DashboardAgent[] = [
    {
      id: "active",
      title: "Restore branch",
      source: "terminal",
      agent: "Codex",
      detail: "desktop",
      lane: "working",
      onOpen,
    },
    {
      id: "wait",
      title: "Preview",
      source: "thread",
      agent: "Claude",
      detail: "Awaiting approval",
      lane: "attention",
      onOpen,
    },
    {
      id: "idle",
      title: "Greet",
      source: "thread",
      agent: "Claude",
      detail: "Stopped",
      lane: "idle",
      onOpen,
    },
    {
      id: "done",
      title: "Landing",
      source: "thread",
      agent: "Codex",
      detail: "Complete",
      lane: "done",
      onOpen,
    },
  ];
  render(
    <AgentDashboard
      onClose={onClose}
      onRefresh={onRefresh}
      onMore={onMore}
      cards={cards}
      busy={false}
      blocked={blocked}
    />,
  );
  return { onOpen, onClose, onRefresh, onMore };
}

it("filters a scoped board by source or search and reveals idle sessions explicitly", () => {
  const { onOpen } = open();
  expect(
    within(screen.getByRole("region", { name: "Needs attention" })).getByText(
      "Preview",
    ),
  ).toBeTruthy();
  expect(
    within(screen.getByRole("region", { name: "Done" })).getByText("Landing"),
  ).toBeTruthy();
  expect(screen.queryByText("Greet")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: /Show idle/ }));
  expect(screen.getByText("Greet")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /Hide idle/ }));
  fireEvent.click(screen.getByRole("radio", { name: "Shells" }));
  expect(screen.queryByText("Preview")).toBeNull();
  const shell = screen.getByText("Restore branch");
  fireEvent.keyDown(shell, { key: "k", code: "KeyK", metaKey: true });
  const field = screen.getByLabelText("Find agent sessions");
  expect(document.activeElement).toBe(field);
  fireEvent.click(screen.getByRole("radio", { name: "Threads" }));
  fireEvent.change(field, { target: { value: "CLAUDE stopped" } });
  expect(screen.queryByText("Restore branch")).toBeNull();
  expect(screen.queryByText("Preview")).toBeNull();
  expect(onOpen).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Greet"));
  expect(onOpen).toHaveBeenCalledOnce();
});

it("offers explicit refresh, pagination and dismissal and disables pending navigation", () => {
  const { onOpen, onClose, onRefresh, onMore } = open(true);
  fireEvent.click(screen.getByText("Preview"));
  expect(onOpen).not.toHaveBeenCalled();
  fireEvent.click(
    screen.getByRole("button", { name: "Refresh agent sessions" }),
  );
  fireEvent.click(screen.getByRole("button", { name: "More threads" }));
  expect(onRefresh).toHaveBeenCalledOnce();
  expect(onMore).toHaveBeenCalledOnce();
  fireEvent.keyDown(screen.getByRole("dialog"), {
    key: "Escape",
    code: "Escape",
  });
  expect(onClose).toHaveBeenCalledOnce();
});

it("dismisses Resources before opening the dashboard", () => {
  const changes: string[] = [];
  render(
    <ResourceManager
      open
      onOpenChange={(open) => changes.push(open ? "open" : "close")}
      onDashboard={() => changes.push("dashboard")}
      onReveal={vi.fn()}
      onRefresh={vi.fn()}
      onEnd={vi.fn()}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Agent dashboard" }));
  expect(changes).toEqual(["close", "dashboard"]);
});
