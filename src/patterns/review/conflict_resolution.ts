import type { GitConflictKind } from "./git/status/git-status-types";
import { findGitConflictBlocks } from "./conflict_blocks";

export type GitConflictFile = {
  revision: string;
  kind: GitConflictKind;
  text: string | null;
};

export const actionLabels = {
  mark_resolved: "Mark as resolved",
  keep_file: "Keep file",
  keep_deletion: "Keep deletion",
};
export type ConflictResolution = keyof typeof actionLabels;
export type GitConflictChange =
  { action: ConflictResolution } | { action: "save"; content: string };

export const conflictLabels: Record<GitConflictKind, string> = {
  both_modified: "Both modified",
  both_added: "Both added",
  both_deleted: "Both deleted",
  deleted_by_us: "Deleted by us",
  deleted_by_them: "Deleted by them",
  added_by_them: "Added by them",
  added_by_us: "Added by us",
};

export function getConflictResolutions(
  entry: GitConflictFile,
): ConflictResolution[] {
  if (entry.text === null) return ["keep_deletion"];
  if (entry.kind === "deleted_by_us" || entry.kind === "deleted_by_them")
    return ["keep_file", "keep_deletion"];
  return ["mark_resolved"];
}

export function hasConflictMarkers(text: string) {
  return /^(?:<<<<<<<|>>>>>>>|\|{7}|={7}[ \t]*$)/m.test(text);
}

export type BlockChoice = "Current" | "Incoming" | "Both";

// Splice complete raw lines, preserving surrounding line endings and the
// absence of a final newline. A diff3 base is context, never part of "Both".
export function resolveBlock(
  text: string,
  block: ReturnType<typeof findGitConflictBlocks>[number],
  choice: BlockChoice,
) {
  const lines = text.split("\n");
  const start = block.startLine - 1;
  const close = block.endLine - 1;
  const current = lines.slice(start + 1, start + 1 + block.current.length);
  const incoming = lines.slice(close - block.incoming.length, close);
  const replacement =
    choice === "Both"
      ? [...current, ...incoming]
      : choice === "Current"
        ? current
        : incoming;
  if (close === lines.length - 1 && replacement.length)
    replacement[replacement.length - 1] = replacement[
      replacement.length - 1
    ]!.replace(/\r$/, "");
  return [
    ...lines.slice(0, start),
    ...replacement,
    ...lines.slice(close + 1),
  ].join("\n");
}

/** A file with each of its conflicts resolved as chosen, in the order they stand in it. */
export function resolveBlocks(text: string, choices: readonly BlockChoice[]) {
  const blocks = findGitConflictBlocks(text, "file");
  if (blocks.length !== choices.length) return;
  // From the last, so the lines of the ones before it stay where they are.
  return blocks.reduceRight(
    (resolved, block, index) => resolveBlock(resolved, block, choices[index]!),
    text,
  );
}

// Browser textareas expose only LF. Retain each untouched logical line's
// original bytes and use the file's first line ending for inserted lines.
export function editedText(previous: string, input: string) {
  if (!previous.includes("\r")) return input;
  const lines = previous.split("\n");
  const next = input.split("\n");
  const eol = previous.match(/\r?\n/)?.[0] ?? "\n";
  let before = 0;
  while (
    before < next.length - 1 &&
    before < lines.length - 1 &&
    next[before] === lines[before]!.replace(/\r$/, "")
  ) {
    next[before] = lines[before]!;
    before++;
  }
  let after = 0;
  while (
    after < next.length - before &&
    after < lines.length - before &&
    next[next.length - after - 1] ===
      lines[lines.length - after - 1]!.replace(/\r$/, "")
  ) {
    next[next.length - after - 1] = lines[lines.length - after - 1]!;
    after++;
  }
  if (eol === "\r\n") {
    for (
      let i = before;
      i < Math.min(next.length - after, next.length - 1);
      i++
    )
      next[i] += "\r";
  }
  return next.join("\n");
}
