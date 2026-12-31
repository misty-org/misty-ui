import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { PullRequestChecks } from "../desktop/src/patterns/review/PullRequestChecks";

afterEach(cleanup);
const checks = [
  { name: "Tests", status: "pass", providerStatus: "SUCCESS" },
  { name: "Build", status: "fail", providerStatus: "canceled" },
  { name: "Tests", status: "pending", providerStatus: "manual" },
  {
    name: "Tests",
    status: "fail",
    providerStatus: "TIMED_OUT",
    url: "https://example.org/ci",
  },
  { name: "Docs", status: "pass", providerStatus: "SKIPPED" },
  { name: "Audit", status: "pass", providerStatus: "NEUTRAL" },
];

it("keeps duplicates, distinguishes approval from failure, and puts failures before passing jobs", () => {
  const refresh = vi.fn(),
    open = vi.fn();
  render(
    <PullRequestChecks checks={checks} onRefresh={refresh} onOpen={open} />,
  );
  expect(
    screen.getAllByRole("listitem").map((item) => item.textContent),
  ).toEqual([
    "TestsAction required",
    "TestsTimed out",
    "BuildCancelled",
    "TestsSuccessful",
    "AuditNeutral",
    "DocsSkipped",
  ]);
  expect(screen.getByText("1 failing")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Open Tests" }));
  expect(open).toHaveBeenCalledWith("https://example.org/ci");
  fireEvent.click(screen.getByRole("button", { name: "Refresh checks" }));
  expect(refresh).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: /Checks/ }));
  expect(screen.queryByRole("listitem")).toBeNull();
});
it("uses the same check verdict in the list, retains older host states and ignores unsafe links", () => {
  const { rerender } = render(<PullRequestChecks checks={checks} compact />);
  expect(screen.getByLabelText("1 failing").textContent).toBe("2/6");
  rerender(
    <PullRequestChecks
      checks={[
        { name: "Legacy", status: "pass", url: "file:///users/private" },
      ]}
      onOpen={vi.fn()}
    />,
  );
  expect(screen.getByText("1/1 passed")).toBeTruthy();
  expect(screen.queryByRole("button", { name: /Open/ })).toBeNull();
  rerender(<PullRequestChecks checks={checks.slice(1, 2)} />);
  expect(screen.getByLabelText("Cancelled")).toBeTruthy();
  rerender(<PullRequestChecks checks={checks.slice(2, 3)} />);
  expect(screen.getByText("1 pending")).toBeTruthy();
});

it("offers an explicit fix draft only in full checks with a failed, timed-out or cancelled run", () => {
  const action = <span>Prepare a draft</span>;
  const view = render(
    <PullRequestChecks checks={checks} compact draftAction={action} />,
  );
  expect(screen.queryByText("Prepare a draft")).toBeNull();
  view.rerender(
    <PullRequestChecks
      checks={checks.filter((check) => check.status !== "fail")}
      draftAction={action}
    />,
  );
  expect(screen.queryByText("Prepare a draft")).toBeNull();
  for (const check of [
    ...checks.filter((check) => check.status === "fail"),
    { name: "Legacy", status: "fail" },
  ]) {
    view.rerender(<PullRequestChecks checks={[check]} draftAction={action} />);
    expect(screen.getByText("Prepare a draft")).toBeTruthy();
  }
});
