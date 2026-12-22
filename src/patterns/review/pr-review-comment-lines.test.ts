import { expect, it } from "vitest";

import { reviewExcerpt, reviewLines } from "./pr-review-comment-lines";

it("reads GitHub patch hunks, where a ++ or -- in the content is not a file header", () => {
  const patch = ["@@ -1,2 +1,2 @@", " const a = 1", "+++count", "---count"].join("\n");
  expect([...reviewLines(patch, false).keys()]).toEqual([1, 2]);
  expect([...reviewLines(patch, true).keys()]).toEqual([1, 2]);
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
