import { describe, expect, it } from "vitest";

import {
  getPRReviewCommentLineNumbersFromPatch,
  reviewLines,
  reviewExcerpt,
} from "./pr-review-comment-lines";

describe("getPRReviewCommentLineNumbersFromPatch", () => {
  it("returns modified-side context and added lines from GitHub patch hunks", () => {
    const patch = [
      "@@ -10,4 +20,5 @@ function example() {",
      " const kept = true",
      "-const oldValue = 1",
      "+const newValue = 1",
      "+const added = true",
      " return kept",
      "@@ -40,2 +51,2 @@ function other() {",
      "-removeMe()",
      "+addMe()",
      " done()",
    ].join("\n");

    expect(getPRReviewCommentLineNumbersFromPatch(patch)).toEqual([
      20, 21, 22, 23, 51, 52,
    ]);
  });

  it("counts added lines whose content begins with ++", () => {
    // Inside a hunk +++count is added ++count content, not a file header.
    const patch = ["@@ -1,1 +1,2 @@", " const a = 1", "+++count"].join("\n");

    expect(getPRReviewCommentLineNumbersFromPatch(patch)).toEqual([1, 2]);
  });

  it("does not treat removed lines whose content begins with -- as commentable", () => {
    // Removed --count content must not advance the new-side line counter.
    const patch = ["@@ -1,2 +1,1 @@", " const a = 1", "---count"].join("\n");

    expect(getPRReviewCommentLineNumbersFromPatch(patch)).toEqual([1]);
  });
});

it("rejects coordinates outside the provider's signed line-number range", () => {
  const patch = "@@ -1 +9007199254740992 @@\n-a\n+b\n";
  expect(reviewLines(patch, false).size).toBe(0);
});

it("keeps old and new coordinates separate and never spans hidden hunks", () => {
  const patch =
    "@@ -12,2 +15,2 @@\n-removed\n+added\n shared\n\\ No newline at end of file\n@@ -19 +21 @@\n-old\n+new";
  const left = reviewLines(patch, true);
  const right = reviewLines(patch, false);
  expect(reviewExcerpt(left, 12, 13)).toBe("removed\nshared");
  expect(reviewExcerpt(right, 15, 16)).toBe("added\nshared");
  expect(reviewExcerpt(left, 12, 19)).toBeUndefined();
  expect(reviewExcerpt(right, 15, 21)).toBeUndefined();
  expect(reviewExcerpt(right, 18, 19)).toBeUndefined();
  expect(reviewExcerpt(right, 16, 15)).toBeUndefined();
  expect(reviewExcerpt(left, 12, Number.MAX_SAFE_INTEGER)).toBeUndefined();
});
