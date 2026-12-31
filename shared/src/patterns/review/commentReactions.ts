/** What a person can answer a comment with on the forge. */
export const reactions = [
  ["+1", "👍", "thumbs up"],
  ["-1", "👎", "thumbs down"],
  ["laugh", "😄", "laugh"],
  ["confused", "😕", "confused"],
  ["heart", "❤️", "heart"],
  ["hooray", "🎉", "hooray"],
  ["rocket", "🚀", "rocket"],
  ["eyes", "👀", "eyes"],
] as const;
export type ReactionKind = (typeof reactions)[number][0];
export type CommentReaction = {
  content: ReactionKind;
  count: number;
  viewerHasReacted: boolean;
};
export type ReviewReactionAction = {
  kind: "reaction";
  commentId: string;
  revision: string;
  content: ReactionKind;
  reacted: boolean;
};
export type CommentReactionSummary = {
  revision: string;
  viewer: string;
  canUpdate?: boolean;
  items: CommentReaction[];
};
/** An issue, then its comments, with what people answered them with. */
export interface IssueReactionPage {
  title: string;
  state: string;
  rows: {
    id: string;
    author: string;
    body: string;
    summary: CommentReactionSummary;
    canUpdate?: boolean;
    canDelete?: boolean;
  }[];
}
