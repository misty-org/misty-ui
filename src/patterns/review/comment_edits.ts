// Changes to a comment the viewer wrote on GitHub.
export type CommentBase = { commentId: string; revision: string };
export type GithubCommentEdit = CommentBase & { kind: "edit"; body: string };
export type GithubCommentChange =
  GithubCommentEdit | (CommentBase & { kind: "delete" });

/** Whether what was typed can replace a comment. */
export const commentCanSave = (text: string, body: string) =>
  !!text.trim() &&
  text.trim() !== body.trim() &&
  new TextEncoder().encode(text.trim()).length <= 65536;
