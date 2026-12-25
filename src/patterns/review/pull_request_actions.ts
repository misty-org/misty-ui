import {
  normalizeGitHubPRMergeMethodSettings,
  resolveGitHubPRMergeMethods,
  type GitHubPRMergeMethod,
} from "./pull-request-merge-methods";

export const pullRequestActionTitles = {
  merge: "Merge",
  ready: "Mark ready for review",
  draft: "Convert to draft",
  close: "Close pull request",
  reopen: "Reopen pull request",
  "disable-auto": "Disable auto-merge",
};
/** The footer's button: the title above it already says what it acts on. */
export const pullRequestActionVerbs = {
  merge: "Merge",
  ready: "Mark ready",
  draft: "Convert",
  close: "Close",
  reopen: "Reopen",
  "disable-auto": "Disable",
};
export const mergeMethodLabels = {
  merge: "Merge commit",
  rebase: "Rebase",
  squash: "Squash",
};
export const pullRequestActionExplanations = {
  ready: "Reviewers can now start reviewing this pull request.",
  draft: "This stops the pull request from merging until it is marked ready.",
  close: "This closes the pull request and keeps its branch.",
  reopen: "This returns the pull request to the open list.",
  "disable-auto":
    "The repository will stop merging this request automatically.",
};

/** What the merge dialog says about its options. */
export const mergeWords = {
  reading: "Checking merge options…",
  unread:
    "Couldn’t read repository preferences. GitHub will check your selection.",
  noMethod: "The repository has no enabled merge method.",
  conflict: "Resolve conflicts and refresh before merging.",
  auto: "Auto-merge when requirements pass",
  autoNow: "The provider can merge immediately if all requirements are met.",
  enableAuto: "Enable",
};

export type PullRequestAction = keyof typeof pullRequestActionTitles;
export type PullRequestMergeOptions = {
  viewerDefaultMergeMethod?: string | null;
  mergeCommitAllowed: boolean;
  squashMergeAllowed: boolean;
  rebaseMergeAllowed: boolean;
  viewerPermission?: string | null;
};

export const hasMergeConflict = (mergeState?: string | null) =>
  mergeState === "DIRTY";

/** The ways a repository lets a request merge, and the one that is chosen. Without its settings, all of them. */
export function mergeChoices(
  preferences: PullRequestMergeOptions | null | undefined,
  choice?: GitHubPRMergeMethod,
) {
  const { methods, defaultMethod } = resolveGitHubPRMergeMethods(
    preferences
      ? normalizeGitHubPRMergeMethodSettings({
          ...preferences,
          defaultMethod: preferences.viewerDefaultMergeMethod,
        })
      : undefined,
  );
  return {
    methods,
    selected: choice && methods.includes(choice) ? choice : defaultMethod,
    unavailable:
      !!preferences &&
      !preferences.mergeCommitAllowed &&
      !preferences.rebaseMergeAllowed &&
      !preferences.squashMergeAllowed,
  };
}
