import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { CombinedDiffViewer } from "../desktop/src/patterns/review/CombinedDiffViewer";
import {
  largePatch,
  patchSummary,
  withoutTrimChanges,
} from "@misty-ui/shared/patterns/review/combinedDiffDisplay";
import { MAX_RENDERED_DIFF_LINES_PER_SIDE } from "@misty-ui/shared/patterns/review/source-control/diff/large-diff-render-limit";

afterEach(cleanup);
const button = (name: string) => screen.getByRole("button", { name });
const metadata = {
  path: "constructor",
  added: 0,
  removed: 0,
  patch: "Binary files a/constructor and b/constructor differ",
};
const rename = {
  path: "__proto__",
  previousPath: "old file",
  added: 0,
  removed: 0,
  patch: "rename from old file\nrename to __proto__",
};
it("uses the same controls to fold files, change layout and configure the read-only preview", () => {
  const setLayout = vi.fn();
  render(
    <CombinedDiffViewer
      files={[metadata, rename]}
      layout="unified"
      onLayoutChange={setLayout}
    />,
  );
  expect(screen.getByText("Binary file changed")).toBeTruthy();
  expect(screen.getByText("Renamed from old file")).toBeTruthy();
  fireEvent.click(button("Collapse all"));
  expect(screen.queryByText("Binary file changed")).toBeNull();
  fireEvent.click(button("Expand all"));
  expect(screen.getByText("Binary file changed")).toBeTruthy();
  fireEvent.click(button("Split diff"));
  expect(setLayout).toHaveBeenCalledWith("split");
  for (const name of ["Wrap lines", "Hide whitespace"]) {
    expect(button(name).getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(button(name));
    expect(button(name).getAttribute("aria-pressed")).toBe("true");
  }
});
it("applies the large diff limit before parsing and lets the user opt in", () => {
  const huge = { ...metadata, added: MAX_RENDERED_DIFF_LINES_PER_SIDE + 1 };
  render(
    <CombinedDiffViewer
      files={[huge]}
      layout="split"
      onLayoutChange={vi.fn()}
    />,
  );
  expect(screen.queryByText("Binary file changed")).toBeNull();
  fireEvent.click(button("Show diff"));
  expect(screen.getByText("Binary file changed")).toBeTruthy();
  expect(largePatch("", 5, MAX_RENDERED_DIFF_LINES_PER_SIDE)).toBe(false);
});
it("keeps whitespace-only edits separate from indentation plus actual changes", () => {
  const header = "diff --git a/a b/a\n--- a/a\n+++ b/a\n@@ -1,2 +1,2 @@\n";
  expect(withoutTrimChanges(header + "- one\n-two\n+one\n+two  \n")).toBeNull();
  expect(withoutTrimChanges(header + "- one\n-two\n+one\n+new  \n")).toBe(
    header + " one\n-two\n+new  \n",
  );
  expect(withoutTrimChanges(header + "- a b\n+a  b\n")).toContain("+a  b");
  expect(
    withoutTrimChanges(header + "-a\n+ a\n\\ No newline at end of file"),
  ).toContain("No newline");
  expect(patchSummary("old mode 100644\nnew mode 100755")).toContain("100755");
});

it("preserves Git hunk ordering in split view on either side of a trimmed line", () => {
  const header = "@@ -1,5 +1,5 @@\n";
  const patch = header + "-a\n-b\n- c\n-d\n-e\n+A\n+B\n+c\n+D\n+E\n";
  expect(withoutTrimChanges(patch)).toBe(
    header + "-a\n-b\n+A\n+B\n c\n-d\n-e\n+D\n+E\n",
  );
  const uneven = "@@ -1,1 +1,2 @@\n-a\n+ b\n+ c\n";
  expect(withoutTrimChanges(uneven)).toBe(uneven);
});
