import { revertHunk } from "./diff_model";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { TurnReviewDialog } from "./TurnReviewDialog";
import { formatTurnReviewComment } from "./turn_review_excerpt";

// jsdom cannot paint the web component. Keep the actual parser, hunk coordinates,
// layout options and rendered annotation controls.
vi.mock("@pierre/diffs/react", () => ({
  FileDiff: ({
    lineAnnotations,
    renderAnnotation,
    options,
  }: {
    lineAnnotations: unknown[];
    renderAnnotation: (annotation: unknown) => ReactNode;
    options: { diffStyle: string; overflow: string };
  }) => (
    <div>
      {options.diffStyle} {options.overflow}
      {lineAnnotations.map((annotation, index) => (
        <div key={index}>{renderAnnotation(annotation)}</div>
      ))}
    </div>
  ),
}));

afterEach(cleanup);
const files = [
  {
    path: "one.ts",
    changes: [
      {
        path: "one.ts",
        patch: "--- a/one.ts\n+++ b/one.ts\n@@ -21 +21 @@\n-a\n+b\n",
      },
    ],
  },
  {
    path: "two.ts",
    changes: [{ path: "two.ts", before: "foo\n", after: "bar\n" }],
  },
] as const;

it("quotes the exact hunk in an editable review across files, only on explicit confirmation", () => {
  const onDraft = vi.fn();
  const onClose = vi.fn();
  render(
    <TurnReviewDialog
      files={files}
      initialPath="one.ts"
      onClose={onClose}
      onDraft={onDraft}
    />,
  );
  expect(screen.getByText("unified scroll")).toBeTruthy();
  fireEvent.click(screen.getByRole("radio", { name: "Split" }));
  fireEvent.click(screen.getByRole("button", { name: "Wrap lines" }));
  expect(screen.getByText("split wrap")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Comment on change" }));
  fireEvent.change(screen.getByLabelText("Review comment"), {
    target: { value: "Explain this change" },
  });
  fireEvent.click(screen.getByRole("button", { name: "two.ts" }));
  expect(
    (screen.getByLabelText("Review comment") as HTMLTextAreaElement).value,
  ).toBe("");
  fireEvent.change(screen.getByLabelText("Review comment"), {
    target: { value: "Keep the original" },
  });
  expect(onDraft).not.toHaveBeenCalled();
  fireEvent.click(
    screen.getByRole("button", { name: "Add 2 comments to prompt" }),
  );
  expect(onDraft).toHaveBeenCalledWith(
    expect.stringContaining("@@ -21,1 +21,1 @@\n-a\n+b"),
  );
  expect(onDraft.mock.calls[0][0]).toContain(
    'Review of "two.ts"\n\nKeep the original',
  );
  expect(onClose).toHaveBeenCalledOnce();
});

it("never substitutes a different file and hides the prompt when the viewer cannot write", () => {
  render(
    <TurnReviewDialog
      files={[
        {
          path: "private.ts",
          changes: [{ path: "private.ts", patch: files[0].changes[0].patch! }],
        },
      ]}
      initialPath="private.ts"
      onClose={vi.fn()}
    />,
  );
  expect(
    screen.getByText("This patch refers to a different file."),
  ).toBeTruthy();
  expect(screen.queryByLabelText("Review comment")).toBeNull();
  expect(screen.queryByRole("button", { name: "Add to prompt" })).toBeNull();
});

it("chooses a fence longer than the longest run of backticks in a review excerpt", () => {
  expect(formatTurnReviewComment("README.md", "Check", "+```js")).toContain(
    "````diff\n+```js\n````",
  );
});

it("keeps the selected file pinned when whitespace filtering removes its only edit from a multi-file turn", () => {
  const patch =
    "diff --git a/a b/a\n--- a/a\n+++ b/a\n@@ -1 +1 @@\n- a\n+a\ndiff --git a/b b/b\n--- a/b\n+++ b/b\n@@ -1 +1 @@\n-old\n+new\n";
  render(
    <TurnReviewDialog
      files={["a", "b"].map((path) => ({ path, changes: [{ patch, path }] }))}
      initialPath="a"
      onClose={vi.fn()}
      onDraft={vi.fn()}
    />,
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Hide whitespace changes" }),
  );
  expect(screen.getByText("No changes after ignoring whitespace")).toBeTruthy();
  expect(
    screen.queryByRole("button", { name: "Comment on change" }),
  ).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "b" }));
  expect(
    screen.getByRole("button", { name: "Comment on change" }),
  ).toBeTruthy();
});

it("reverts only the visible hunk, retaining ignored whitespace outside and inside its context", () => {
  const spacer = "x\n".repeat(14);
  const before = "  top\n" + spacer + "  local\nold\n" + spacer + "end\n";
  const after = "top\n" + spacer + "local\nnew\n" + spacer + "last\n";
  expect(revertHunk("a", before, after, 0, true)).toBe(
    after.replace("new", "old"),
  );
  expect(revertHunk("a", before, after, 1, true)).toBe(
    after.replace("last", "end"),
  );
  expect(revertHunk("a", before, after, 0)).toBe("  " + after);
});

it("only offers a verified working file and closes after an explicit open", async () => {
  const onClose = vi.fn();
  const open = vi.fn(async () => true);
  render(
    <TurnReviewDialog
      files={files}
      initialPath="one.ts"
      onClose={onClose}
      resolveWorkingFile={async (file) =>
        file.path === "two.ts" ? open : undefined
      }
    />,
  );
  const name = "Open working file";
  expect(screen.queryByRole("button", { name })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "two.ts" }));
  const button = await screen.findByRole("button", { name });
  expect(open).not.toHaveBeenCalled();
  fireEvent.click(button);
  await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
  expect(open).toHaveBeenCalledOnce();
});

it("retains excerpts and comments on other files when opening a live file", async () => {
  const onDraft = vi.fn();
  const onClose = vi.fn();
  render(
    <TurnReviewDialog
      files={files}
      initialPath="one.ts"
      onClose={onClose}
      onDraft={onDraft}
      resolveWorkingFile={async () => async () => true}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Comment on change" }));
  fireEvent.change(screen.getByLabelText("Review comment"), {
    target: { value: "Keep this" },
  });
  fireEvent.click(screen.getByRole("button", { name: "two.ts" }));
  fireEvent.click(
    await screen.findByRole("button", { name: "Open working file" }),
  );
  expect(await screen.findByText(/Opened in Files/)).toBeTruthy();
  expect(onClose).not.toHaveBeenCalled();
  expect(onDraft).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Add to prompt" }));
  expect(onDraft).toHaveBeenCalledWith(
    expect.stringContaining("@@ -21,1 +21,1 @@"),
  );
  expect(onDraft).toHaveBeenCalledWith(expect.stringContaining("Keep this"));
});

it("invalidates an in-flight handoff when selection changes and preserves a draft on refusal", async () => {
  let current: (() => boolean) | undefined;
  let finish: ((result: boolean) => void) | undefined;
  const onClose = vi.fn();
  render(
    <TurnReviewDialog
      files={files}
      initialPath="one.ts"
      onClose={onClose}
      onDraft={vi.fn()}
      resolveWorkingFile={async (file, active) => {
        if (file.path === "one.ts") {
          current = active;
          return () =>
            new Promise<boolean>((resolve) => {
              finish = resolve;
            });
        }
        return async () => false;
      }}
    />,
  );
  const name = "Open working file";
  fireEvent.click(await screen.findByRole("button", { name }));
  expect(current?.()).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "two.ts" }));
  expect(current?.()).toBe(false);
  finish?.(true);
  fireEvent.change(screen.getByLabelText("Review comment"), {
    target: { value: "New note" },
  });
  fireEvent.click(await screen.findByRole("button", { name }));
  await screen.findByText(/Couldn’t verify/);
  expect(screen.queryByRole("button", { name })).toBeNull();
  expect(screen.getByDisplayValue("New note")).toBeTruthy();
  expect(onClose).not.toHaveBeenCalled();
});
