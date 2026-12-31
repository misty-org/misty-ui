import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  PullRequestActionDialog,
  type PullRequestActionDialogProps,
} from "../desktop/src/patterns/review/PullRequestActionDialog";

afterEach(cleanup);
function example(overrides: Partial<PullRequestActionDialogProps> = {}) {
  const props = {
    title: "Update the sidebar",
    number: 27,
    head: "sidebar",
    base: "main",
    action: "merge",
    headSha: "abcdef01".repeat(5),
    allowAuto: true,
    onClose: vi.fn(),
    onSubmit: vi.fn().mockResolvedValue(undefined),
    readOptions: vi
      .fn()
      .mockResolvedValue({
        viewerDefaultMergeMethod: "REBASE",
        rebaseMergeAllowed: true,
        mergeCommitAllowed: false,
        squashMergeAllowed: true,
      }),
    ...overrides,
  } satisfies PullRequestActionDialogProps;
  render(<PullRequestActionDialog {...props} />);
  return props;
}
const button = (name: string) => screen.getByRole("button", { name });
it("loads allowed methods, selects the repository preference, and requires confirmation", async () => {
  const props = example();
  expect(button("Merge").hasAttribute("disabled")).toBe(true);
  expect(
    (await screen.findByRole("radio", { name: "Rebase" })).getAttribute(
      "aria-checked",
    ),
  ).toBe("true");
  expect(screen.queryByRole("radio", { name: "Merge commit" })).toBeNull();
  fireEvent.click(screen.getByRole("radio", { name: "Squash" }));
  fireEvent.click(screen.getByRole("switch"));
  expect(props.onSubmit).not.toHaveBeenCalled();
  fireEvent.click(button("Enable"));
  await waitFor(() => expect(props.onClose).toHaveBeenCalledTimes(1));
  expect(props.onSubmit).toHaveBeenCalledExactlyOnceWith("squash", true);
});
it("keeps conflicting changes blocked and never invokes the provider on cancel", async () => {
  const props = example({ mergeState: "DIRTY" });
  await screen.findByText(/Resolve conflicts/);
  fireEvent.click(button("Merge"));
  fireEvent.click(button("Cancel"));
  expect(props.onSubmit).not.toHaveBeenCalled();
  expect(props.onClose).toHaveBeenCalledOnce();
});
it("does not retry a failed merge or dismiss the reviewed commit on failure", async () => {
  const submit = vi.fn().mockRejectedValue(new Error("The branch moved."));
  const props = example({ onSubmit: submit });
  await screen.findByRole("radio", { name: "Rebase" });
  fireEvent.click(button("Merge"));
  expect((await screen.findByRole("alert")).textContent).toContain(
    "branch moved",
  );
  expect(submit).toHaveBeenCalledExactlyOnceWith("rebase", false);
  expect(props.onClose).not.toHaveBeenCalled();
});
it("confirms a state change without a merge probe or auto-merge", async () => {
  const props = example({ action: "close" });
  // The corner button is also named Close, so press the one whose text says it.
  fireEvent.click(screen.getByText("Close"));
  await waitFor(() => expect(props.onClose).toHaveBeenCalledOnce());
  expect(props.readOptions).not.toHaveBeenCalled();
  expect(props.onSubmit).toHaveBeenCalledExactlyOnceWith(undefined, false);
});
