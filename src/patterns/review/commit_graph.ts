import {
  buildDefaultGitHistoryColorMap,
  buildGitHistoryViewModels,
} from "./source-control/history/git-history-graph";
import { parseGitDecorationRefs } from "./source-control/history/git-history-decorations";

export { graphRow, SWIMLANE_WIDTH, CIRCLE_RADIUS, CIRCLE_STROKE_WIDTH } from "./source-control/history/graph-row";
export { graphTones } from "./source-control/history/graph-tones";
export type { GitHistoryItemViewModel } from "./source-control/history/git-history-graph";

export interface CommitGraphEntry {
  sha: string;
  shortSha: string;
  subject: string;
  author: string;
  dateIso: string;
  parentIds?: string[];
  decorations?: string;
  body?: string;
}

/** The branches and tags at a commit. */
export function commitRefs(commit: CommitGraphEntry) {
  return parseGitDecorationRefs(commit.decorations ?? "", commit.sha, ", ");
}

/** Every commit with the lanes that pass its row. */
export function commitGraphRows(commits: readonly CommitGraphEntry[]) {
  const items = commits.map((commit) => ({
    id: commit.sha,
    displayId: commit.shortSha,
    subject: commit.subject,
    message: commit.body || commit.subject,
    author: commit.author,
    parentIds: commit.parentIds ?? [],
    references: commitRefs(commit),
  }));
  const tip = commits[0];
  const currentRef = tip && {
    id:
      tip.decorations?.match(/(?:^|, )HEAD -> ([^ ]+?)(?:, |$)/)?.[1] ?? "HEAD",
    name: "HEAD",
    revision: tip.sha,
  };
  const remoteRef = items
    .flatMap((item) => item.references)
    .find((ref) => ref.category === "remote branches");
  return buildGitHistoryViewModels(
    items,
    buildDefaultGitHistoryColorMap({ currentRef, remoteRef }),
    currentRef,
    remoteRef,
  );
}

