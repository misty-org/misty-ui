import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { CommitGraphEntry } from "./GitCommitGraph";
import { GitCommitGraph } from "./GitCommitGraph";
import { GitCommitMenu } from "./GitCommitMenu";
import {
  GitCommitActionDialog,
  type GitCommitActionDialogProps,
} from "./GitCommitActionDialog";
import { GitSequencerBar } from "./GitSequencerBar";

afterEach(cleanup);
const commit: CommitGraphEntry = {
  sha: "ac30b21" + "c".repeat(33),
  shortSha: "ac30b21",
  subject: "Fix sidebar layout",
  author: "Reviewer",
  dateIso: "2026-04-05",
  parentIds: ["d".repeat(40)],
};

it("sends the exact right-clicked row for review while preserving selection and copy actions", async () => {
  const onSelect = vi.fn(),
    onCherryPick = vi.fn(),
    onRevert = vi.fn();
  const tip = {
    ...commit,
    subject: "Later change",
    sha: "a".repeat(40),
    shortSha: "aaaaaaa",
    parentIds: [commit.sha],
  };
  render(
    <GitCommitGraph
      commits={[tip, commit]}
      selected={tip.sha}
      onSelect={onSelect}
      actions={{ onCherryPick, onRevert }}
    />,
  );
  fireEvent.contextMenu(
    screen.getByRole("button", { name: /Fix sidebar layout/ }),
  );
  const action = await screen.findByRole("menuitem", { name: "Cherry-pick" });
  fireEvent.pointerMove(action, { pointerType: "mouse" });
  expect(
    screen.getByRole("menuitem", { name: "Copy commit hash" }),
  ).toBeTruthy();
  expect(
    screen.queryByRole("menuitem", { name: "Create branch here" }),
  ).toBeNull();
  expect(onCherryPick).not.toHaveBeenCalled();
  fireEvent.click(action);
  expect(onCherryPick).toHaveBeenCalledExactlyOnceWith(commit);
  expect(onSelect).not.toHaveBeenCalled();
  expect(onRevert).not.toHaveBeenCalled();
});
it("opens the details menu by keyboard and requests revert only when selected", async () => {
  const onRevert = vi.fn();
  render(<GitCommitMenu commit={commit} onRevert={onRevert} />);
  fireEvent.keyDown(screen.getByRole("button", { name: "Commit actions" }), {
    key: "Enter",
  });
  const revert = await screen.findByRole("menuitem", { name: "Revert" });
  fireEvent.pointerMove(revert, { pointerType: "mouse" });
  expect(onRevert).not.toHaveBeenCalled();
  fireEvent.keyDown(revert, { key: "Enter" });
  expect(onRevert).toHaveBeenCalledExactlyOnceWith(commit);
});

it("explains merge restrictions on hover while permitting a branch at a merge", async () => {
  const onCherryPick = vi.fn(),
    onRevert = vi.fn(),
    onCreateBranch = vi.fn();
  const merge = { ...commit, parentIds: ["a", "b"] };
  render(
    <GitCommitMenu
      commit={merge}
      onCherryPick={onCherryPick}
      onRevert={onRevert}
      onCreateBranch={onCreateBranch}
    />,
  );
  fireEvent.keyDown(screen.getByRole("button", { name: "Commit actions" }), {
    key: "Enter",
  });
  const pick = await screen.findByRole("menuitem", { name: "Cherry-pick" });
  expect(pick.getAttribute("aria-disabled")).toBe("true");
  const revert = screen.getByRole("menuitem", { name: "Revert" });
  expect(revert.getAttribute("aria-disabled")).toBe("true");
  fireEvent.pointerMove(pick, { pointerType: "mouse" });
  expect(
    (await screen.findByRole("tooltip", {}, { timeout: 2000 })).textContent,
  ).toContain("mainline parent");
  fireEvent.click(pick);
  fireEvent.click(revert);
  expect(onCherryPick).not.toHaveBeenCalled();
  expect(onRevert).not.toHaveBeenCalled();
  fireEvent.keyDown(
    screen.getByRole("menuitem", { name: "Create branch here" }),
    { key: "Enter" },
  );
  expect(onCreateBranch).toHaveBeenCalledExactlyOnceWith(merge);
});
it("retains read-only history when no write handlers are supplied", async () => {
  render(<GitCommitMenu commit={commit} />);
  fireEvent.keyDown(screen.getByRole("button", { name: "Commit actions" }), {
    key: "Enter",
  });
  expect(
    (await screen.findAllByRole("menuitem")).map((item) => item.textContent),
  ).toEqual(["Copy commit hash", "Copy commit message"]);
});

const review = (action: GitCommitActionDialogProps["action"]) => ({
  action,
  sha: commit.sha,
  subject: commit.subject,
  branch: "main",
  pending: false,
  onConfirm: vi.fn(),
  onClose: vi.fn(),
});
it("validates the branch in both the field and submit handler, then clears it when the target changes", () => {
  const props = review("branch");
  const { rerender } = render(<GitCommitActionDialog {...props} />);
  const field = screen.getByRole("textbox", {
    name: "Branch name",
  }) as HTMLInputElement;
  const submit = screen.getByRole("button", { name: "Create branch" });
  expect(submit.hasAttribute("disabled")).toBe(true);
  for (const name of [
    "main",
    "HEAD",
    "a..b",
    ".hidden",
    "a.lock",
    "@{1}",
    "-x",
    "a/b/",
    " topic",
  ]) {
    fireEvent.change(field, { target: { value: name } });
    expect(field.getAttribute("aria-invalid")).toBe("true");
    fireEvent.submit(field.form!);
  }
  expect(props.onConfirm).not.toHaveBeenCalled();
  fireEvent.change(field, { target: { value: "fix/sidebar" } });
  fireEvent.click(submit);
  expect(props.onConfirm).toHaveBeenCalledExactlyOnceWith("fix/sidebar");
  rerender(<GitCommitActionDialog {...props} error="Branch already exists." />);
  expect(screen.getByRole("alert").textContent).toBe("Branch already exists.");
  expect(field.value).toBe("fix/sidebar");
  rerender(<GitCommitActionDialog {...props} sha={"b".repeat(40)} />);
  expect((screen.getByRole("textbox") as HTMLInputElement).value).toBe("");
});
it("allows Escape to dismiss abort review before confirmation", () => {
  const props = review("abort");
  render(<GitCommitActionDialog {...props} />);
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
  expect(props.onClose).toHaveBeenCalledOnce();
  expect(props.onConfirm).not.toHaveBeenCalled();
});

it.each([
  ["cherryPick", "Cherry-pick", /new commit/],
  ["revert", "Revert", /undoes these changes/],
  ["continue", "Continue", /staged changes/],
  ["abort", "Abort", /discards your in-progress conflict resolutions/],
] as const)(
  "requires confirmation for %s and protects pending work",
  (action, label, warning) => {
    const props = review(action);
    const { rerender } = render(<GitCommitActionDialog {...props} />);
    expect(screen.getByText(warning)).toBeTruthy();
    expect(screen.getByText("main")).toBeTruthy();
    expect(screen.getByText(commit.subject)).toBeTruthy();
    expect(screen.getByText(commit.sha)).toBeTruthy();
    expect(props.onConfirm).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: label }));
    expect(props.onConfirm).toHaveBeenCalledExactlyOnceWith();
    rerender(<GitCommitActionDialog {...props} pending />);
    fireEvent.click(screen.getByRole("button", { name: label }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(props.onConfirm).toHaveBeenCalledOnce();
    expect(props.onClose).not.toHaveBeenCalled();
  },
);
it("only offers Continue after staging and separates the abort review from continuing", () => {
  const onContinue = vi.fn(),
    onAbort = vi.fn();
  const props = { sha: commit.sha, onContinue, onAbort };
  const { rerender } = render(
    <GitSequencerBar {...props} operation="cherryPick" canContinue={false} />,
  );
  expect(screen.getByRole("status").textContent).toContain(
    "Cherry-picking ac30b21",
  );
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  expect(onContinue).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Abort" }));
  expect(onAbort).toHaveBeenCalledOnce();
  rerender(<GitSequencerBar {...props} operation="revert" canContinue />);
  expect(screen.getByRole("status").textContent).toContain("Reverting ac30b21");
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  expect(onContinue).toHaveBeenCalledOnce();
  expect(onAbort).toHaveBeenCalledOnce();
});
