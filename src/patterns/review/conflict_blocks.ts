// Adapted from Orca editor/monaco/monaco-conflict-decorations.ts and
// editor/conflict-review/ConflictComponents.tsx. MIT, see NOTICE.
// Copyright (c) 2026 Lovecast Inc.
export type ConflictNavigationDirection = "previous" | "next";

export function getNextConflictNavigationIndex({
  currentIndex,
  direction,
  total,
}: {
  currentIndex: number | null;
  direction: ConflictNavigationDirection;
  total: number;
}): number | null {
  if (total <= 0) return null;
  if (currentIndex === null || currentIndex < 0 || currentIndex >= total)
    return direction === "previous" ? total - 1 : 0;
  return direction === "previous"
    ? (currentIndex + total - 1) % total
    : (currentIndex + 1) % total;
}

type ConflictBlock = {
  startLine: number;
  endLine: number;
  current: string[];
  base?: string[];
  incoming: string[];
};

// Git's working-tree comparison is a unified diff. Its old side can itself
// contain markers, and adjacent hunks can omit arbitrary text between them.
// Never infer a complete conflict across a gap or from removed content.
function* newSide(patch: string) {
  let start = 0;
  let remaining = 0;
  let lines: string[] = [];
  for (const row of patch.split(/\r?\n/)) {
    const match = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(row);
    if (match) {
      start = Number(match[1]);
      remaining = Number(match[2] ?? 1);
      lines = [];
    } else if (remaining && (row.startsWith("+") || row.startsWith(" "))) {
      lines.push(row.slice(1));
      if (--remaining === 0) yield { start, lines };
    } else if (!row.startsWith("-") && !row.startsWith("\\ ")) {
      remaining = 0;
    }
  }
}

export function findGitConflictBlocks(
  content: string,
  source: "patch" | "file",
): ConflictBlock[] {
  const blocks: ConflictBlock[] = [];
  const chunks =
    source === "file"
      ? [{ start: 1, lines: content.split(/\r?\n/) }]
      : newSide(content);
  for (const { start, lines } of chunks) {
    let open = -1;
    let base = -1;
    let separator = -1;
    let width = 0;
    for (const [index, line] of lines.entries()) {
      const marker = /^(<{7,}|>{7,}|\|{7,}|={7,})(?:\s|$)/.exec(line)?.[1];
      if (!marker) continue;
      if (marker[0] === "<") {
        open = index;
        width = marker.length;
        base = separator = -1;
      } else if (open !== -1 && marker.length === width) {
        if (marker[0] === "|" && separator === -1) base = index;
        if (marker[0] === "=" && marker === line) separator = index;
        if (marker[0] === ">") {
          if (separator !== -1) {
            blocks.push({
              startLine: start + open,
              endLine: start + index,
              current: lines.slice(open + 1, base === -1 ? separator : base),
              base: base === -1 ? undefined : lines.slice(base + 1, separator),
              incoming: lines.slice(separator + 1, index),
            });
          }
          open = -1;
        }
      }
    }
  }
  return blocks;
}
