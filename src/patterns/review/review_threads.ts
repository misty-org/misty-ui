import type { CommentReactionSummary } from "./comment_reactions";

export interface PullRequestThread {
  id: string;
  path: string;
  start?: number | null;
  line?: number | null;
  left?: boolean;
  outdated?: boolean;
  resolved: boolean;
  hunk?: string | null;
  moreReplies?: boolean;
  comments: {
    id: string | null;
    author: string;
    reactions?: CommentReactionSummary | null;
    body: string;
    createdAt?: string | null;
    url?: string | null;
  }[];
}
export type ReviewThreadAction =
  { kind: "reply"; body: string } | { kind: "resolve" | "reopen" };

/** The file and lines a thread is about. */
export function threadLabel({ path, start, line }: PullRequestThread) {
  const range = line ? ":" + (start && start !== line ? start + "–" : "") + line : "";
  return (path || "Review thread") + range;
}
