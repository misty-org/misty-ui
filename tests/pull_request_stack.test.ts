// Adapted from T3 Code client-runtime pullRequestStack.test.ts and web
// pullRequestDetail.logic.test.ts. MIT, Copyright (c) 2026 T3 Tools Inc.
import { describe, expect, it } from "vitest";
import {
  allowsSinglePullRequestMerge,
  pullRequestStackMergeScope,
  stackRebaseScope,
  type PullRequestStack,
} from "../src/patterns/review/pull_request_stack";
const stack: PullRequestStack = {
  number: 10,
  viewer: "viewer",
  base: "main",
  layers: [1, 2, 3].map((number) => ({
    number,
    headSha: `sha-${number}`,
    title: "A pull request",
    headBranch: `layer-${number}`,
    state: "open" as const,
    isDraft: false,
  })),
};
describe("stack merge scope", () => {
  it("merges only the prefix through the selected PR, preserving host order", () => {
    const scope = pullRequestStackMergeScope(stack, 2);
    expect(scope.position).toBe(2);
    expect(scope.heads).toEqual([
      { number: 1, headSha: "sha-1" },
      { number: 2, headSha: "sha-2" },
    ]);
    expect(scope.blocker).toBeNull();
    expect(pullRequestStackMergeScope(stack, 3).heads).toHaveLength(3);
  });
  it("excludes already merged layers from the expected head revisions", () => {
    const updated = {
      ...stack,
      layers: stack.layers.map((layer) =>
        layer.number === 1
          ? { ...layer, state: "merged" as const, headSha: "" }
          : layer,
      ),
    };
    expect(pullRequestStackMergeScope(updated, 2).heads).toEqual([
      { number: 2, headSha: "sha-2" },
    ]);
    expect(pullRequestStackMergeScope(updated, 2).blocker).toBeNull();
    expect(pullRequestStackMergeScope(updated, 1).blocker).toBe(
      "no-open-layers",
    );
  });
  it("blocks closed and draft dependencies, but permits them above the target", () => {
    const closed = {
      ...stack,
      layers: stack.layers.map((layer) =>
        layer.number === 2 ? { ...layer, state: "closed" as const } : layer,
      ),
    };
    expect(pullRequestStackMergeScope(closed, 3).blocker).toBe("closed-layers");
    expect(pullRequestStackMergeScope(closed, 1).blocker).toBeNull();
    const draft = {
      ...stack,
      layers: stack.layers.map((layer) =>
        layer.number === 2 ? { ...layer, isDraft: true } : layer,
      ),
    };
    expect(pullRequestStackMergeScope(draft, 3).blocker).toBe("draft-layers");
    expect(pullRequestStackMergeScope(draft, 1).blocker).toBeNull();
  });
  it("blocks missing revisions and a PR removed from the stack", () => {
    const unknown = {
      ...stack,
      layers: stack.layers.map((layer) => ({ ...layer, headSha: "" })),
    };
    expect(pullRequestStackMergeScope(unknown, 2).blocker).toBe(
      "missing-revisions",
    );
    expect(pullRequestStackMergeScope(stack, 99).blocker).toBe("not-in-stack");
  });
});
describe("single-PR merge compatibility during stack discovery", () => {
  it.each([
    [false, true, false, null, true],
    [true, false, true, null, false],
    [true, false, false, "Lookup failed", false],
    [true, true, false, null, false],
    [true, false, false, null, true],
  ] as const)(
    "capability=%s stack=%s pending=%s error=%s permits=%s",
    (supportsStackActions, hasStack, stackPending, stackError, allowed) => {
      expect(
        allowsSinglePullRequestMerge({
          supportsStackActions,
          hasStack,
          stackPending,
          stackError,
        }),
      ).toBe(allowed);
    },
  );
});

describe("cascading stack rebases", () => {
  const reviewed: PullRequestStack = {
    ...stack,
    layers: stack.layers.map((layer) => ({
      ...layer,
      headSha: String(layer.number).repeat(40),
      state: layer.number === 1 ? "merged" : "open",
      isDraft: layer.number === 2,
    })),
  };
  it("targets the last layer, keeps drafts and excludes an already merged prefix", () => {
    expect(stackRebaseScope(reviewed, 2, false)).toBeUndefined();
    expect(stackRebaseScope(reviewed, 3, false)).toEqual({
      blocker: null,
      layers: reviewed.layers.slice(1),
    });
    expect(stackRebaseScope(reviewed, 3, true)?.blocker).toBeTruthy();
    expect(stackRebaseScope(reviewed, 3)?.blocker).toBeTruthy();
  });
  it("rejects closed or interleaved layers, missing heads and duplicate or base branches", () => {
    for (const change of [
      { state: "closed" as const },
      { headSha: "" },
      { headBranch: "main" },
      { headBranch: "layer-3" },
    ]) {
      const invalid = {
        ...reviewed,
        layers: reviewed.layers.map((layer) =>
          layer.number === 2 ? { ...layer, ...change } : layer,
        ),
      };
      expect(stackRebaseScope(invalid, 3, false)?.blocker).toBeTruthy();
    }
    const mixed = {
      ...reviewed,
      layers: reviewed.layers.map((layer) => ({
        ...layer,
        state: layer.number === 2 ? ("merged" as const) : ("open" as const),
      })),
    };
    expect(stackRebaseScope(mixed, 3, false)?.blocker).toBeTruthy();
  });
});
