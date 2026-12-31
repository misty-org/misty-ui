import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  GitCommitGraph,
  GitCommitDetails,
} from "../desktop/src/patterns/review/GitCommitGraph";
import { parseGitDecorationRefs } from "@misty-ui/shared/patterns/review/source-control/history/git-history-decorations";

const entry = (sha: string, parentIds: string[], decorations = "") => ({
  sha,
  parentIds,
  decorations,
  author: "Misty",
  subject: "Commit " + sha,
  shortSha: sha.slice(0, 7),
  dateIso: "",
});
const commits = [
  entry(
    "tip",
    ["topic", "main"],
    "HEAD -> refs/heads/feature,one, tag: refs/tags/v1",
  ),
  entry("topic", ["root"]),
  entry("main", ["root"], "refs/remotes/origin/main"),
  entry("root", []),
];
afterEach(cleanup);
it("preserves comma-bearing branch names, tags, and merge lanes in the graph renderer", () => {
  const onSelect = vi.fn();
  const { container } = render(
    <GitCommitGraph commits={commits} selected="tip" onSelect={onSelect} />,
  );
  expect(
    parseGitDecorationRefs(commits[0]!.decorations, "tip", ", ").map(
      (ref) => ref.name,
    ),
  ).toEqual(["feature,one", "v1"]);
  expect(
    container.querySelectorAll("svg[viewBox^='0 0 '][height='24']"),
  ).toHaveLength(4);
  const graph = screen.getByRole("group", { name: "Commit graph" });
  expect(
    graph.querySelectorAll('path[stroke^="var(--color-tone-"]').length,
  ).toBeGreaterThan(2);
  fireEvent.keyDown(screen.getByRole("button", { name: /Commit tip/ }), {
    key: "ArrowDown",
  });
  expect(onSelect).toHaveBeenCalledWith("topic");
  fireEvent.click(screen.getByRole("button", { name: /Commit main/ }));
  expect(onSelect).toHaveBeenLastCalledWith("main");
});
it("distinguishes loaded merge parents from parents beyond the last loaded page", () => {
  const onParent = vi.fn();
  render(
    <GitCommitDetails
      commit={commits[0]!}
      onParent={onParent}
      parentLoaded={(id) => id === "main"}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "View parent main" }));
  expect(onParent).toHaveBeenCalledExactlyOnceWith("main");
  expect(
    screen.getByRole("button", { name: "Copy parent hash topic" }),
  ).toBeTruthy();
});
