// Adapted from Orca editor/commands/editor-shortcuts.ts for the same
// line changes as Misty's DiffView. MIT, Copyright (c) 2026 Lovecast Inc.
import { parseDiffFromFile } from "@pierre/diffs";

export type WorkspaceChange = {
  line: number;
  from: number;
  to: number;
  original: string;
  marker: { side: "old" | "new"; line: number };
};

function offsets(text: string) {
  const starts = [0];
  for (let at = text.indexOf("\n"); at !== -1; at = text.indexOf("\n", at + 1))
    starts.push(at + 1);
  return (line: number) => starts[Math.max(0, line)] ?? text.length;
}

// Keep every actual changed block, including adjacent edits that share a
// context hunk. Work on UTF-16 positions so the editor can undo one block.
export function workspaceChanges(path: string, before: string, after: string) {
  if (before === after) return [];
  const diff = parseDiffFromFile(
    { name: path, contents: before },
    { name: path, contents: after },
  );
  const oldAt = offsets(before);
  const newAt = offsets(after);
  const changes: WorkspaceChange[] = [];
  for (const hunk of diff.hunks) {
    for (const part of hunk.hunkContent) {
      if (part.type !== "change") continue;
      const first = Math.max(0, part.additionLineIndex);
      const old = Math.max(0, part.deletionLineIndex);
      changes.push({
        line: first + 1,
        from: newAt(first),
        to: newAt(first + part.additions),
        original: before.slice(oldAt(old), oldAt(old + part.deletions)),
        marker: part.additions
          ? { side: "new", line: first + 1 }
          : { side: "old", line: old + 1 },
      });
    }
  }
  return changes;
}

export function initialChange(
  changes: WorkspaceChange[],
  line: number,
  direction: "previous" | "next",
) {
  if (direction === "previous") {
    const index = changes.findLastIndex((change) => change.line <= line);
    return index === -1 ? changes.length - 1 : index;
  }
  const index = changes.findIndex((change) => change.line >= line);
  return index === -1 ? 0 : index;
}
