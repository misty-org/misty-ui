import {
  cleanup,
  render,
  screen,
  fireEvent,
  within,
  waitFor,
} from "@testing-library/react";
import { it, expect, afterEach, vi } from "vitest";
import { PullRequestChecks, type CheckLogSource } from "./PullRequestChecks";
import { findInitialCheckLogDiagnostic } from "./check-log-initial-diagnostic-position";

afterEach(cleanup);

const job = {
  id: 12,
  name: "Linux",
  state: "failed",
  failedSteps: ["Build binaries"],
};
const viewer = { id: 9, login: "developer" };
function source() {
  return {
    key: "rev",
    revision: "a".repeat(40),
    canRerun: true,
    provider: "GitLab",
    current: () => true,
    onInvalidate: () => () => undefined,
    read: vi
      .fn()
      .mockResolvedValue({
        viewer,
        jobs: [job],
        selected: 12,
        logUnavailable: true,
        excerpt: null,
        hasMore: false,
      }),
    rerun: vi.fn(),
  } satisfies CheckLogSource;
}
function view(inspection: CheckLogSource) {
  return (
    <PullRequestChecks
      checks={[
        {
          name: "Pipeline",
          status: "fail",
          url: "https://gitlab.com/org/repo/-/pipelines/14",
        },
      ]}
      inspection={() => inspection}
    />
  );
}

it("keeps failed step details available when a log expires and never automatically retries a provider write", async () => {
  const current = source();
  current.rerun.mockRejectedValue(new Error("raw provider error"));
  render(view(current));
  expect(current.read).not.toHaveBeenCalled();
  fireEvent.click(
    screen.getByRole("button", { name: "View logs for Pipeline" }),
  );
  await screen.findByText(/Logs may still/);
  expect(screen.getByText("Build binaries")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Rerun job" }));
  const dialog = await screen.findByRole("alertdialog");
  expect(current.rerun).not.toHaveBeenCalled();
  fireEvent.click(within(dialog).getByText("Rerun job"));
  await screen.findByText(/Rerun unconfirmed/);
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  expect(current.rerun).toHaveBeenCalledExactlyOnceWith(job, viewer);
  expect(document.body.textContent).not.toContain("raw provider error");
  expect(
    screen.getByRole("button", { name: "Rerun job" }).hasAttribute("disabled"),
  ).toBe(true);
});

it("drops the previous log on a revision change and hides rerun without a verified provider account", async () => {
  const current = source();
  current.read.mockResolvedValue({
    jobs: [job],
    selected: 12,
    excerpt: { text: "local details", truncated: false },
    viewer: null,
    hasMore: false,
  });
  const { rerender } = render(view(current));
  fireEvent.click(
    screen.getByRole("button", { name: "View logs for Pipeline" }),
  );
  await screen.findByText("local details");
  expect(screen.queryByRole("button", { name: "Rerun job" })).toBeNull();
  rerender(view({ ...current, key: "new" }));
  expect(screen.queryByText("local details")).toBeNull();
  expect(current.read).toHaveBeenCalledTimes(1);
});

it("anchors the most recent actionable diagnostic and skips generic process-exit boilerplate", () => {
  const text =
    "Error: historical failure\n… earlier errors …\n##[error]Process completed with exit code 1.\nError: missing config\n    at build.ts:12:3";
  const anchor = findInitialCheckLogDiagnostic(text);
  expect(text.slice(anchor?.start, anchor?.end)).toBe("Error: missing config");
  expect(
    text.slice(anchor?.nearbyStackStart, anchor?.nearbyStackEnd),
  ).toContain("build.ts");
});
