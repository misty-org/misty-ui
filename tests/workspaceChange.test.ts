import { expect, it } from "vitest";
import {
  workspaceChanges,
  initialChange,
} from "../desktop/src/navigation/workspaces/workspaceChange";

it("addresses separate changes in one hunk, wraps selection and restores UTF-16 boundaries", () => {
  const before = "🐋 one\nkeep\nthree\n";
  const after = "🐋 newer\nkeep\nlast\n";
  const changes = workspaceChanges("test.txt", before, after);
  expect(changes.map((c) => c.line)).toEqual([1, 3]);
  expect(initialChange(changes, 2, "previous")).toBe(0);
  expect(initialChange(changes, 2, "next")).toBe(1);
  expect(initialChange(changes, 7, "next")).toBe(0);
  const block = changes[1]!;
  expect(
    after.slice(0, block.from) + block.original + after.slice(block.to),
  ).toBe("🐋 newer\nkeep\nthree\n");
});

it("round trips insertions, deletions, terminal newlines and sparse multi-hunk files without touching unrelated lines", () => {
  const middle = "same\n".repeat(40);
  const variants = [
    "",
    "x",
    "\n",
    "\n\n",
    "new\n",
    "🐋 a\nb\nc",
    "x\n" + middle + "a",
    middle + "z\n",
    "y\n" + middle,
  ];
  for (const before of variants) {
    for (const after of variants) {
      let reverted = after;
      for (const block of workspaceChanges(
        "test.txt",
        before,
        after,
      ).reverse()) {
        reverted =
          reverted.slice(0, block.from) +
          block.original +
          reverted.slice(block.to);
      }
      expect(reverted, JSON.stringify({ before, after })).toBe(before);
    }
  }
});
