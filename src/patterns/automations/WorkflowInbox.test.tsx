import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { WorkflowInbox, type WorkflowInboxRun } from "./WorkflowInbox";
import {
  workflowInboxNext,
  workflowInboxQueue,
  workflowInboxStep,
  type WorkflowInboxRow,
} from "./workflow_inbox";

afterEach(cleanup);

function run(name: string, day: number, waiting = true): WorkflowInboxRun {
  const status = waiting ? "waiting_approval" : "queued";
  return {
    name,
    workflow: name.toLowerCase(),
    id: String(day),
    startedAt: "2026-12-0" + day + "T10:00:00Z",
    destination: "Agent on Laptop",
    steps: [
      { id: "step", name: "Check files", message: "Read " + name, status },
    ],
    status,
    approval: waiting
      ? { id: "step", title: "Check files", count: 1, canApprove: true }
      : undefined,
    openThread: vi.fn(),
    decide: vi.fn(async () => true),
  };
}
const row = (title: string) =>
  screen.getByRole("button", { name: new RegExp(title) });
it("navigates review requests with a keyboard and opens the focused thread without approving", () => {
  const a = run("One", 1),
    b = run("Two", 2),
    c = run("Three", 3, false);
  render(<WorkflowInbox busy={false} runs={[a, b, c]} />);
  expect(screen.getByText("Read Three")).toBeTruthy();
  fireEvent.click(screen.getByText("Needs you (2)"));
  expect(screen.getByText("Read Two")).toBeTruthy();
  expect(screen.queryByText("Three")).toBeNull();
  fireEvent.keyDown(row("Two"), { key: "j" });
  expect(document.activeElement).toBe(row("One"));
  expect(screen.getByText("Read One")).toBeTruthy();
  fireEvent.keyDown(row("One"), { key: "ArrowUp" });
  expect(document.activeElement).toBe(row("Two"));
  row("One").focus();
  fireEvent.keyDown(row("One"), { key: "l" });
  expect(a.openThread).toHaveBeenCalledOnce();
  expect(b.openThread).not.toHaveBeenCalled();
  expect(a.decide).not.toHaveBeenCalled();
  expect(b.decide).not.toHaveBeenCalled();
  const search = screen.getByLabelText("Search workflow runs");
  fireEvent.change(search, { target: { value: "FILES  OnE laptop" } });
  expect(screen.getByText("Read One")).toBeTruthy();
  fireEvent.change(search, { target: { value: "missing" } });
  expect(screen.getByText("No matching workflows.")).toBeTruthy();
});
it("keeps answered items in place for this session only and drops records that lose access", async () => {
  const a = run("One", 1),
    b = run("Two", 2);
  const panel = render(<WorkflowInbox busy={false} runs={[a, b]} />);
  fireEvent.click(screen.getByText("Needs you (2)"));
  fireEvent.click(row("Approve step"));
  await screen.findByText("Read One");
  expect(b.decide).toHaveBeenCalledExactlyOnceWith(true);
  panel.rerender(
    <WorkflowInbox busy={false} runs={[a, run("Two", 2, false)]} />,
  );
  expect(screen.getByText("Needs you (1)")).toBeTruthy();
  expect(screen.getByText("Read One")).toBeTruthy();
  fireEvent.click(row("Two"));
  expect(
    screen.getByText("Prompts queued. Check the thread for results."),
  ).toBeTruthy();
  expect(screen.queryByText("Approve step")).toBeNull();
  panel.rerender(<WorkflowInbox busy={false} runs={[a]} />);
  expect(screen.queryByText("Two")).toBeNull();
  expect(screen.getByText("Read One")).toBeTruthy();
});
it("blocks approvals of stale or inaccessible steps and locks repeat submissions", async () => {
  const base = run("One", 1);
  const item = (count: number, canApprove: boolean) => ({
    ...base,
    approval: { ...base.approval!, count, canApprove },
  });
  const panel = render(<WorkflowInbox busy={false} runs={[item(0, false)]} />);
  expect(screen.queryByText("Decline")).toBeNull();
  expect(screen.getByText(/review step changed/)).toBeTruthy();
  panel.rerender(<WorkflowInbox busy={false} runs={[item(2, false)]} />);
  expect(row("Approve 2 steps")).toHaveProperty("disabled", true);
  fireEvent.click(row("Decline"));
  fireEvent.click(row("Decline"));
  expect(base.decide).toHaveBeenCalledExactlyOnceWith(false);
  await waitFor(() => expect(row("Decline")).toHaveProperty("disabled", false));
});
it("sorts and steps over answered rows, then returns to the nearest previous open request", () => {
  const make = (key: string): WorkflowInboxRow => ({
    key,
    runId: key,
    title: key,
    askedAt: key,
    workflow: "ship",
    kind: "review",
    destination: "mac",
    stepNames: ["Test"],
  });
  const queue = workflowInboxQueue(
    [make("3"), make("1")],
    [make("2"), make("1")],
    { text: "mac ship", kind: "review", sort: "oldest" },
  );
  const open = (key: string) => key !== "2";
  expect(queue.map((r) => r.key)).toEqual(["1", "2", "3"]);
  expect(workflowInboxStep(queue, "1", 1, open)).toBe("3");
  expect(workflowInboxNext(queue, "3", open)).toBe("1");
  expect(workflowInboxNext(queue, "1", () => false)).toBeNull();
});

it("links each branch once, keeps its continuations together and reviews the active gate", () => {
  const item = run("Review", 1);
  const a = item.steps[0]!;
  const openBranch = vi.fn();
  item.steps = [
    { ...a, branch: 1 },
    { ...a, branch: 1, id: "next", name: "Follow-up", status: "pending" },
    { ...a, branch: 2, id: "docs", name: "Check docs" },
  ];
  render(<WorkflowInbox busy={false} runs={[{ ...item, openBranch }]} />);
  expect(screen.getByText("2. Follow-up")).toBeTruthy();
  expect(screen.getByText("3. Check docs")).toBeTruthy();
  expect(screen.getByText("Review later")).toBeTruthy();
  expect(
    screen.getByText(/in branch 1. Declining cancels every unqueued prompt/),
  ).toBeTruthy();
  fireEvent.click(row("Open thread 2"));
  fireEvent.click(row("Open thread 1"));
  expect(openBranch.mock.calls).toEqual([[2], [1]]);
  expect(item.openThread).not.toHaveBeenCalled();
  expect(item.decide).not.toHaveBeenCalled();
});

it("checks results only on demand, renders plain text and clears on a run switch", async () => {
  const read = vi.fn(async (_signal: AbortSignal) => "<b>First</b> second");
  const a = {
    ...run("One", 2, false),
    readOutput: {
      key: "one",
      current: () => true,
      onInvalidate: () => () => {},
      read,
    },
  };
  render(<WorkflowInbox busy={false} runs={[a, run("Two", 1, false)]} />);
  expect(read).not.toHaveBeenCalled();
  fireEvent.click(row("Check results"));
  expect(await screen.findByText("<b>First</b> second")).toBeTruthy();
  expect(row("Copy workflow result")).toBeTruthy();
  fireEvent.click(row("Two"));
  expect(screen.queryByText("<b>First</b> second")).toBeNull();
});

it("shows the preceding reply on demand without answering the approval", async () => {
  const item = run("Verify", 1);
  const read = vi.fn(async () => "<script>Audit</script>");
  const source = {
    key: "wait",
    prior: { name: "Audit", approval: "step", branch: 1 },
    current: () => true,
    onInvalidate: () => () => {},
    read,
  };
  item.steps = [{ ...item.steps[0]!, branch: 1 }];
  const form = (branch: number) => (
    <WorkflowInbox
      busy={false}
      runs={[
        {
          ...item,
          readOutput: { ...source, prior: { ...source.prior, branch } },
        },
      ]}
    />
  );
  const view = render(form(1));
  expect(read).not.toHaveBeenCalled();
  fireEvent.click(row("Check previous reply"));
  expect(await screen.findByText("<script>Audit</script>")).toBeTruthy();
  expect(row("Copy previous reply")).toBeTruthy();
  expect(item.decide).not.toHaveBeenCalled();
  expect(item.openThread).not.toHaveBeenCalled();
  view.rerender(form(2));
  expect(screen.queryByText("Check previous reply")).toBeNull();
  expect(screen.queryByText("<script>Audit</script>")).toBeNull();
});
