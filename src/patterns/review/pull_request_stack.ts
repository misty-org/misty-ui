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

// An update-branch is validated against the last layer and every unmerged head. A merged prefix can supply the old parent for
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

export const stackBlockers: Record<PullRequestStackMergeBlocker, string> = {
  "not-in-stack": "Refresh to check this pull request’s stack.",
  "no-open-layers": "Select an open pull request to merge through it.",
  "closed-layers":
    "Reopen the closed pull requests below this one before merging.",
  "draft-layers": "Mark the drafts in this merge ready for review first.",
  "missing-revisions": "Refresh the stack to verify the missing revisions.",
};

export type StackAction = "merge" | "enable" | "disable" | "rebase";

/** Only someone who can write to the repository changes a stack. */
export const mayChangeStack = (
  options: { viewerPermission?: string | null } | null | undefined,
) =>
  !!options &&
  ["WRITE", "MAINTAIN", "ADMIN"].includes(options.viewerPermission ?? "");

export const stackPermission = {
  unread: "Couldn’t verify permissions. Close and reopen to retry.",
  none: "GitHub write access is required to change this stack.",
  noMethod: "This repository has no enabled merge method.",
};

/** What is said before a stack is changed. */
export function stackWords(
  action: StackAction,
  stack: PullRequestStack,
  number: number,
  remote: string,
): { title: string; body: string; warning?: string; confirm: string } {
  const which = `stack #${stack.number} through #${number}`;
  switch (action) {
    case "rebase":
      return {
        title: `Rebase ${which}`,
        body: `As @${stack.viewer}, rebase these open branches from bottom to top onto ${stack.base} in a temporary checkout. Only branches in ${remote} are eligible.`,
        warning:
          "This rewrites remote branch history and may restart checks. The atomic force-with-lease push updates all changed branches together or none. Your local checkout stays unchanged.",
        confirm: "Confirm stack rebase",
      };
    case "disable":
      return {
        title: `Cancel auto-merge for ${which}`,
        body: `As @${stack.viewer} on ${remote}, turn off auto-merge on #${number} and the layers it covers. This cannot undo a completed merge or cancel separate requests on other layers.`,
        confirm: "Confirm cancellation",
      };
    case "enable":
      return {
        title: `Auto-merge ${which}`,
        body: `As @${stack.viewer} on ${remote}, allow GitHub to merge through #${number} into ${stack.base} when requirements pass. It may merge immediately. Higher layers stay out of this request.`,
        confirm: "Confirm stack auto-merge",
      };
    case "merge":
      return {
        title: `Merge ${which}`,
        body: `Merge into ${stack.base} on ${remote} as @${stack.viewer}. GitHub will process these revisions in order. Higher layers stay out of this merge.`,
        confirm: "Confirm stack merge",
      };
  }
}
