import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, it, expect, vi } from "vitest";
import { DraftWorkspaceDialog } from "./DraftWorkspaceDialog";
afterEach(cleanup);
const head = { label: "Main", value: "head", sha: "a".repeat(40) };
const topic = {
  label: "Topic (remote)",
  value: "remote/topic",
  sha: "b".repeat(40),
};
const props = () => ({
  action: "branch" as const,
  provider: "Codex",
  permission: "plan" as const,
  models: [{ value: "one", label: "One" }],
  selected: "one",
  prompt: "check this",
  clone: "/checkout",
  branches: [head, topic],
  onShow: vi.fn(),
  onClose: vi.fn(),
  onRun: vi.fn(),
  onStop: vi.fn(),
});
const button = () => screen.getByRole("button", { name: "Run privately" });
const consent = () => fireEvent.click(screen.getByRole("checkbox"));
it("focuses branch search and clears consent when the target changes", async () => {
  const input = props();
  render(<DraftWorkspaceDialog {...input} />);
  const search = screen.getByLabelText("Filter starting branches");
  await waitFor(() => expect(document.activeElement).toBe(search));
  fireEvent.click(button());
  expect(input.onRun).not.toHaveBeenCalled();
  consent();
  fireEvent.change(search, { target: { value: "topic" } });
  fireEvent.click(button());
  expect(input.onRun).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Topic (remote)"));
  expect(screen.getByRole("checkbox").getAttribute("aria-checked")).toBe(
    "false",
  );
  consent();
  fireEvent.click(button());
  expect(input.onRun).toHaveBeenCalledExactlyOnceWith({
    branch: "remote/topic",
    model: "one",
    previous: false,
  });
});
it("reviews existing local edits and preserves the current chat on cancellation", () => {
  const input = props();
  render(
    <DraftWorkspaceDialog
      {...input}
      action="previousWorktree"
      previous={{ folder: "/private", branch: topic }}
    />,
  );
  expect(screen.getByText(/changes already in it/)).toBeTruthy();
  expect(screen.queryByLabelText("Filter starting branches")).toBeNull();
  fireEvent.click(button());
  fireEvent.click(screen.getByText("Current chat"));
  expect(screen.queryByRole("button", { name: "Run privately" })).toBeNull();
  fireEvent.click(screen.getByText("Keep editing"));
  expect(input.onClose).toHaveBeenCalledOnce();
  expect(input.onRun).not.toHaveBeenCalled();
});
it("never falls back from a missing previous worktree to creating one", () => {
  const input = props();
  render(<DraftWorkspaceDialog {...input} action="previousWorktree" />);
  expect(screen.getByText(/No previous worktree/)).toBeTruthy();
  fireEvent.click(button());
  expect(input.onRun).not.toHaveBeenCalled();
});
it("keeps the stop action available during the run", () => {
  const input = props();
  render(<DraftWorkspaceDialog {...input} phase="running" folder="/private" />);
  fireEvent.keyDown(screen.getByText("Stop"), { key: "Escape" });
  expect(input.onClose).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Stop"));
  expect(input.onStop).toHaveBeenCalledOnce();
  expect(screen.queryByRole("button", { name: "Run privately" })).toBeNull();
});

it.each([
  ["feature/ΟΣΑ", "feature/ΟΣ"],
  ["café-review", "cafe\u0301 review"],
  ["work-in-progress", "work in  progress"],
])("finds %s using T3 ref search", (label, query) => {
  const input = props();
  render(
    <DraftWorkspaceDialog {...input} branches={[head, { ...topic, label }]} />,
  );
  fireEvent.change(screen.getByLabelText("Filter starting branches"), {
    target: { value: query },
  });
  expect(screen.getByText(label)).toBeTruthy();
  expect(screen.queryByText("Main")).toBeNull();
  fireEvent.click(button());
  expect(input.onRun).not.toHaveBeenCalled();
});
