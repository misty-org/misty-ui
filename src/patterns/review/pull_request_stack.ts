// From T3 Code 3230a8a3, packages/client-runtime/src/pullRequestStack.ts
// and pullRequestDetail.logic.ts. MIT, Copyright (c) 2026 T3 Tools Inc.
import type { GitHubPRMergeMethod } from "./pull-request-merge-methods";

export type StackMergeMethod = GitHubPRMergeMethod;
export interface PullRequestStack {
  number: number;
  base: string;
  viewer: string;
  layers: {
    number: number;
    title: string;
    headBranch: string;
    headSha: string;
    state: "open" | "closed" | "merged";
    isDraft: boolean;
  }[];
}

/** Why a stack cannot merge through a layer; each client words it. */
export type PullRequestStackMergeBlocker =
  | "not-in-stack"
  | "no-open-layers"
  | "closed-layers"
  | "draft-layers"
  | "missing-revisions";

/** The layers a merge through `number` lands, bottom first, with the heads it pins. */
export function pullRequestStackMergeScope(
  stack: PullRequestStack,
  number: number,
) {
  const position = stack.layers.findIndex((layer) => layer.number === number);
  const layers = stack.layers
    .slice(0, position + 1)
    .filter((layer) => layer.state !== "merged");
  const heads = layers.flatMap((layer) =>
    layer.headSha ? [{ number: layer.number, headSha: layer.headSha }] : [],
  );
  const blocker: PullRequestStackMergeBlocker | null =
    position < 0
      ? "not-in-stack"
      : stack.layers[position]?.state !== "open" || layers.length === 0
        ? "no-open-layers"
        : layers.some((layer) => layer.state !== "open")
          ? "closed-layers"
          : layers.some((layer) => layer.isDraft)
            ? "draft-layers"
            : heads.length !== layers.length
              ? "missing-revisions"
              : null;
  return { position: position + 1, layers, heads, blocker };
}

export function allowsSinglePullRequestMerge(input: {
  supportsStackActions: boolean;
  hasStack: boolean;
  stackPending: boolean;
  stackError: string | null;
}): boolean {
  return (
    !input.supportsStackActions ||
    (!input.hasStack && !input.stackPending && input.stackError === null)
  );
}

// T3 githubStackActions.ts validates an update-branch against the last layer
// and every unmerged head. A merged prefix can supply the old parent for
// rebasing the first open layer. Drafts are writable even before review.
export function stackRebaseScope(
  stack: PullRequestStack,
  number: number,
  autoMerge?: boolean,
) {
  if (stack.layers.at(-1)?.number !== number) return;
  const start = stack.layers.findIndex((layer) => layer.state !== "merged");
  const layers = start < 0 ? [] : stack.layers.slice(start);
  const refs = new Set([stack.base]);
  let blocker: string | null = null;
  if (autoMerge !== false) {
    blocker = autoMerge
      ? "Cancel stack auto-merge before rebasing."
      : "Refresh to verify auto-merge before rebasing.";
  } else if (!layers.length || layers.some((layer) => layer.state !== "open")) {
    blocker = "Rebasing requires open layers above any merged layers.";
  } else {
    for (const layer of layers) {
      if (
        !/^[0-9a-f]{40}$/i.test(layer.headSha) ||
        !layer.headBranch ||
        refs.has(layer.headBranch)
      ) {
        blocker =
          "Rebasing requires a verified revision and a separate branch for each open layer.";
        break;
      }
      refs.add(layer.headBranch);
    }
  }
  return { layers, blocker };
}
