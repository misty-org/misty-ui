import type { GitHistoryGraphColorId } from "./git-history-types";

export const graphTones = {
  "git-graph-ref": "blue",
  "git-graph-remote-ref": "teal",
  "git-graph-base-ref": "muted",
  "git-graph-lane-1": "violet",
  "git-graph-lane-2": "green",
  "git-graph-lane-3": "amber",
  "git-graph-lane-4": "pink",
  "git-graph-lane-5": "teal",
} as const satisfies Record<GitHistoryGraphColorId, string>;
