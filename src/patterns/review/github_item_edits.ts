// Orca task-page-github-status-actions and gh-edit-close-as-duplicate.
// MIT, Copyright (c) 2026 Lovecast Inc. See NOTICE.
import type { FieldEntry } from "./GitHubItemFields";

export type GitHubCloseReason = "completed" | "not_planned" | "duplicate";
export interface GitHubItemDetails {
  number: number;
  state: "open" | "closed";
  title: string;
  body: string;
  viewer: FieldEntry;
  revision: string;
}
export type ItemEdit = { action: "edit"; title?: string; body?: string };
export type GitHubItemOperation =
  | ItemEdit
  | { action: "close"; reason: "completed" | "not_planned" }
  | { action: "duplicate"; number: number; revision: string }
  | { action: "closeIssue" }
  | { action: "reopen" };
export interface GitHubItemUpdate {
  viewer: FieldEntry;
  revision: string;
  operation: GitHubItemOperation;
}

export function duplicateIssue(value: string, current: number) {
  const trimmed = value.trim().replace(/^#/, "");
  if (!trimmed) return { error: "Enter an issue number in this repository." };
  if (!/^\d+$/.test(trimmed)) return { error: "Use a whole issue number." };
  const number = Number(trimmed);
  if (!Number.isSafeInteger(number) || number <= 0)
    return { error: "Use a positive issue number." };
  if (number === current) return { error: "Choose a different issue." };
  return { number };
}

export function itemEdits(
  old: GitHubItemDetails,
  title: string,
  body: string,
): ItemEdit {
  const patch: ItemEdit = { action: "edit" };
  if (old.title !== title && old.title !== title.trim())
    patch.title = title.trim();
  if (old.body !== body) patch.body = body;
  return patch;
}

export function validateItemText(patch: ItemEdit) {
  if (
    patch.title !== undefined &&
    (!patch.title ||
      [...patch.title].length > 256 ||
      /[\p{Cc}\p{Bidi_Control}]/u.test(patch.title))
  )
    return "Use a title between 1 and 256 characters without control characters.";
  if (
    patch.body !== undefined &&
    ([...patch.body].length > 65_536 || patch.body.includes("\0"))
  )
    return "Use a description of at most 65,536 characters without null bytes.";
}

// The donor strips these prefixes only when someone marks an MR ready.
// Metadata edits must not change its draft status as a side effect.
const draftPrefix =
  /^(?:(?:draft|wip)\s*:\s*|(?:draft|wip)\s+-\s+|\[(?:draft|wip)\]\s*|\((?:draft|wip)\)\s*)/i;
export function validateGitLabEdits(
  edit: ItemEdit,
  original: string,
  mr: boolean,
) {
  if (
    mr &&
    edit.title !== undefined &&
    draftPrefix.test(original) !== draftPrefix.test(edit.title)
  )
    return "Keep the merge request’s draft status unchanged when editing its title.";
  if (edit.body?.split(/\r?\n/).some((line) => /^\s*\/[a-z]/i.test(line)))
    return "Remove lines starting with slash commands. GitLab can apply them as additional actions.";
}
