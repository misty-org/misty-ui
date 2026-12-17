import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { CoordinatorRuns, type CoordinatorRun } from "./CoordinatorRuns";

afterEach(cleanup);
const run: CoordinatorRun = {
  id: "release",
  objective: "Prepare release",
  tasks: [
    { id: "build", displayName: "Build", status: "blocked", deps: [] },
    { id: "ship", displayName: "Ship", status: "pending", deps: ["build"] },
  ],
  gates: [
    {
      id: "gate",
      task: "build",
      question: "Which target?",
      options: ["Debug", "Release"],
      status: "pending",
    },
  ],
};
it("holds the decision for review and shows the dependency by name", async () => {
  const onResolve = vi.fn().mockResolvedValue(undefined);
  render(<CoordinatorRuns runs={[run]} onResolve={onResolve} />);
  expect(screen.getByText("Waiting for Build")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Debug" }));
  expect(onResolve).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Resolve" }));
  await waitFor(() =>
    expect(onResolve).toHaveBeenCalledExactlyOnceWith({
      run: "release",
      gate: "gate",
      resolution: "Debug",
    }),
  );
});
it("keeps edits on a concurrent decision and hides host errors", async () => {
  render(
    <CoordinatorRuns
      runs={[run]}
      onResolve={vi.fn().mockRejectedValue(new Error("host detail"))}
    />,
  );
  fireEvent.change(screen.getByLabelText("Which target?"), {
    target: { value: "  Both " },
  });
  fireEvent.click(screen.getByRole("button", { name: "Resolve" }));
  expect(await screen.findByText(/Couldn’t save/)).toBeTruthy();
  expect(screen.queryByText(/host detail/)).toBeNull();
  expect(
    (screen.getByLabelText("Which target?") as HTMLInputElement).value,
  ).toBe("  Both ");
});
it("shows retained results without requiring the thread to be the active run", () => {
  render(
    <CoordinatorRuns
      runs={[
        {
          ...run,
          gates: [],
          retained: [
            {
              id: "w",
              title: "Check",
              state: "completed",
              result: "Tests passed",
            },
          ],
        },
      ]}
      onResolve={vi.fn()}
    />,
  );
  expect(screen.getByText("Tests passed")).toBeTruthy();
});
it("keeps expired decisions readable without offering an active answer", () => {
  render(
    <CoordinatorRuns
      runs={[{ ...run, historical: true }]}
      onResolve={vi.fn()}
    />,
  );
  expect(screen.getByText("Which target?")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Resolve" })).toBeNull();
  expect(screen.queryByRole("textbox")).toBeNull();
});

it("keeps the latest answer visible and older worker replies collapsed", () => {
  render(
    <CoordinatorRuns
      runs={[
        {
          ...run,
          gates: [],
          retained: [
            {
              id: "worker",
              state: "completed",
              title: "Test",
              earlier: ["first reply", "second reply"],
              result: "final answer",
              partial: true,
            },
          ],
        },
      ]}
      onResolve={vi.fn()}
    />,
  );
  expect(screen.getByText("final answer")).toBeTruthy();
  expect(screen.getByText("Some worker output was omitted.")).toBeTruthy();
  expect(screen.queryByText("first reply")).toBeNull();
  fireEvent.click(screen.getByText("Earlier replies"));
  expect(screen.getByText("second reply")).toBeTruthy();
  fireEvent.click(screen.getByText("Earlier replies"));
  expect(screen.queryByText("first reply")).toBeNull();
});

it("reveals only retained worktrees on request and hides host details", async () => {
  const worker = { id: "w", title: "Build", state: "completed" };
  const runs = [
    {
      ...run,
      retained: [
        {
          ...worker,
          worktreeId: "worker_11111111-2222-3333-4444-555555555555",
        },
        { ...worker, id: "missing" },
        { ...worker, id: "invalid", worktreeId: "worker_../other" },
      ],
    },
  ];
  const onShowWorktree = vi
    .fn()
    .mockRejectedValue(new Error("private host details"));
  const view = render(<CoordinatorRuns runs={runs} onResolve={vi.fn()} />);
  expect(screen.queryByRole("button", { name: "Show worktree" })).toBeNull();
  view.rerender(
    <CoordinatorRuns
      runs={runs}
      onResolve={vi.fn()}
      onShowWorktree={onShowWorktree}
    />,
  );
  expect(onShowWorktree).not.toHaveBeenCalled();
  const button = screen.getByRole("button", { name: "Show worktree" });
  fireEvent.click(button);
  expect(onShowWorktree).toHaveBeenCalledExactlyOnceWith("release", "w");
  expect(await screen.findByText(/Couldn’t show this worktree/)).toBeTruthy();
  expect(screen.queryByText(/private host details|worker_/)).toBeNull();
  expect(button.hasAttribute("disabled")).toBe(false);
});

it("keeps top-level worktrees reachable after collapsing the owning run", async () => {
  const onShowWorktree = vi.fn().mockResolvedValue(undefined);
  render(
    <CoordinatorRuns
      runs={[
        {
          ...run,
          gates: [],
          retained: [
            {
              id: "top",
              title: "Research",
              state: "done",
              worktree: "new-top-level",
              worktreeId: "worker_11111111-2222-3333-4444-555555555555",
            },
            {
              id: "child",
              title: "Nested",
              state: "done",
              worktree: "new-child",
              worktreeId: "worker_22222222-2222-3333-4444-555555555555",
            },
          ],
        },
      ]}
      onResolve={vi.fn()}
      onShowWorktree={onShowWorktree}
    />,
  );
  expect(screen.getAllByRole("button", { name: "Show worktree" })).toHaveLength(
    2,
  );
  fireEvent.click(screen.getByRole("button", { name: /Prepare release/ }));
  expect(screen.queryByText("Nested (done)")).toBeNull();
  expect(screen.getByText("Research (done)")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Show worktree" }));
  await waitFor(() =>
    expect(onShowWorktree).toHaveBeenCalledWith("release", "top"),
  );
});

const failure = {
  run: "release",
  dispatchId: "build",
  settlement: "build-1",
  state: "failed" as const,
  acknowledged: false,
  title: "Compile app",
  createdAt: "2026-01-01",
  engine: "codex",
  reason: "Type mismatch",
  message: "<img src='/no-fetch'>",
};
it("clears only visible eligible failures and restores the exact reviewed record", async () => {
  const second = {
    ...failure,
    dispatchId: "tests",
    title: "Test app",
    settlement: "test-1",
    state: "unexpected" as const,
  };
  const stopped = {
    ...failure,
    dispatchId: "stop",
    title: "Canceled",
    settlement: "stop-1",
    state: "stopped" as const,
  };
  const change = vi.fn().mockResolvedValue(undefined);
  const content = (acknowledged: boolean) => (
    <CoordinatorRuns
      runs={[
        {
          ...run,
          results: [
            { ...failure, acknowledged },
            { ...second, acknowledged },
            stopped,
          ],
        },
      ]}
      onResolve={vi.fn()}
      onAcknowledge={change}
    />
  );
  const view = render(content(false));
  fireEvent.click(screen.getByRole("button", { name: /Compile app/ }));
  expect(screen.getByText("Type mismatch")).toBeTruthy();
  expect(screen.getByText("<img src='/no-fetch'>")).toBeTruthy();
  expect(document.querySelector('img[src="/no-fetch"]')).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
  const first = { run: "release", dispatchId: "build", settlement: "build-1" };
  await waitFor(() =>
    expect(change).toHaveBeenCalledExactlyOnceWith({
      acknowledged: true,
      settlements: [
        first,
        { run: "release", dispatchId: "tests", settlement: "test-1" },
      ],
    }),
  );
  view.rerender(content(true));
  expect(screen.queryByRole("button", { name: "Clear all" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: /History · 3/ }));
  fireEvent.click(screen.getByRole("button", { name: /Compile app/ }));
  fireEvent.click(screen.getByRole("button", { name: "Undo clear" }));
  await waitFor(() =>
    expect(change).toHaveBeenLastCalledWith({
      acknowledged: false,
      settlements: [first],
    }),
  );
});

it("leaves historical failures readable and hides acknowledgement controls", () => {
  render(
    <CoordinatorRuns
      runs={[{ ...run, historical: true, results: [failure] }]}
      onResolve={vi.fn()}
      onAcknowledge={vi.fn()}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: /History · 1/ }));
  fireEvent.click(screen.getByRole("button", { name: /Compile app/ }));
  expect(screen.getByText("Type mismatch")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Clear failure" })).toBeNull();
});

it("retains failed results and masks rejected host details", async () => {
  const failed = vi.fn().mockRejectedValue(new Error("sensitive"));
  render(
    <CoordinatorRuns
      runs={[{ ...run, results: [failure] }]}
      onResolve={vi.fn()}
      onAcknowledge={failed}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: /Compile app/ }));
  fireEvent.click(screen.getByRole("button", { name: "Clear failure" }));
  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(screen.queryByText("sensitive")).toBeNull();
  expect(screen.getByText("Type mismatch")).toBeTruthy();
});
