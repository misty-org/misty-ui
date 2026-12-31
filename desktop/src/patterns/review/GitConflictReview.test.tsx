import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { GitConflictReview } from "./GitConflictReview";
import {
  findGitConflictBlocks,
  getNextConflictNavigationIndex,
} from "@misty-ui/shared/patterns/review/conflictBlocks";

afterEach(cleanup);

const first = [
  "<<<<<<< HEAD",
  "saved",
  "||||||| common",
  "before",
  "=======",
  "theirs",
  ">>>>>>> topic",
];
const second = [
  "<<<<<<<< topic",
  "========",
  "<a href='/'>literal</a>",
  ">>>>>>>> merge",
];

it("shows only saved lines, cycles through diff3 and custom markers, and preserves the original diff", () => {
  render(
    <GitConflictReview
      path="src/file.ts"
      source="file"
      content={[...first, "", ...second].join("\r\n")}
    >
      Plain diff
    </GitConflictReview>,
  );
  expect(screen.getByText("saved")).toBeTruthy();
  expect(screen.getByText("before")).toBeTruthy();
  expect(screen.getByText("theirs")).toBeTruthy();
  const click = (name: string) =>
    fireEvent.click(screen.getByRole("button", { name }));
  click("Previous conflict");
  expect(screen.getByRole("status").textContent).toMatch(/2 of 2, lines 9–12/);
  expect(screen.getByText("No lines")).toBeTruthy();
  expect(screen.queryByText("Base")).toBeNull();
  expect(screen.getByText("<a href='/'>literal</a>")).toBeTruthy();
  expect(screen.queryByRole("link")).toBeNull();
  click("Show diff");
  expect(screen.getByText("Plain diff")).toBeTruthy();
  click("Review conflicts");
  click("Next conflict");
  expect(screen.getByRole("status").textContent).toMatch(/1 of 2, lines 1–7/);
});

it("counts unchanged lines in HEAD hunks, never reconstructing a block from removed lines, truncated hunks or gaps", () => {
  const patch = [
    "@@ -2,7 +2,0 @@",
    ...first.map((line) => "-" + line),
    "@@ -20,1 +13,2 @@",
    "+<<<<<<< not contiguous",
    " text",
    "@@ -50,0 +42,2 @@",
    "+=======",
    "+>>>>>>> other",
    "@@ -90,1 +84,7 @@",
    ...first.map((line, index) => (index === 1 ? " " : "+") + line),
    "@@ -100,0 +98,12 @@",
    ...first.map((line) => "+" + line),
  ].join("\n");
  expect(findGitConflictBlocks(patch, "patch")).toEqual([
    {
      startLine: 84,
      endLine: 90,
      current: ["saved"],
      base: ["before"],
      incoming: ["theirs"],
    },
  ]);
  expect(
    findGitConflictBlocks("<<<<<<< HEAD\n>>>>>>>> feature", "file"),
  ).toEqual([]);
  expect(
    getNextConflictNavigationIndex({
      total: 0,
      currentIndex: null,
      direction: "next",
    }),
  ).toBeNull();
  expect(
    getNextConflictNavigationIndex({
      total: 2,
      currentIndex: null,
      direction: "previous",
    }),
  ).toBe(1);
});
