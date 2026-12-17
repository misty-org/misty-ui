// From T3 Code 3230a8a3 packages/client-runtime/src/reviewGuideTour.ts.
// Copyright (c) 2026 T3 Tools Inc. MIT, see NOTICE.
import { parsePatchFiles, type FileDiffMetadata } from "@pierre/diffs";
import type { GuideExcerpt, GuideFile } from "./review_guide";

export interface DiffRow {
  readonly kind: "context" | "addition" | "deletion";
  readonly oldLine: number | null;
  readonly newLine: number | null;
  readonly oldAt: number;
  readonly newAt: number;
  readonly text: string;
  readonly hunk: number;
}

export function fileDiffRows(file: FileDiffMetadata): ReadonlyArray<DiffRow> {
  const rows: DiffRow[] = [];
  file.hunks.forEach((hunk, hunkIndex) => {
    let oldAt = hunk.deletionStart;
    let newAt = hunk.additionStart;
    for (const content of hunk.hunkContent) {
      if (content.type === "context") {
        for (let offset = 0; offset < content.lines; offset += 1) {
          rows.push({
            kind: "context",
            oldLine: oldAt,
            newLine: newAt,
            oldAt,
            newAt,
            text: file.additionLines[content.additionLineIndex + offset] ?? "",
            hunk: hunkIndex,
          });
          oldAt += 1;
          newAt += 1;
        }
        continue;
      }
      for (let offset = 0; offset < content.deletions; offset += 1) {
        rows.push({
          kind: "deletion",
          oldLine: oldAt,
          newLine: null,
          oldAt,
          newAt,
          text: file.deletionLines[content.deletionLineIndex + offset] ?? "",
          hunk: hunkIndex,
        });
        oldAt += 1;
      }
      for (let offset = 0; offset < content.additions; offset += 1) {
        rows.push({
          kind: "addition",
          oldLine: null,
          newLine: newAt,
          oldAt,
          newAt,
          text: file.additionLines[content.additionLineIndex + offset] ?? "",
          hunk: hunkIndex,
        });
        newAt += 1;
      }
    }
  });
  return rows;
}

export function excerptRows(
  rows: ReadonlyArray<DiffRow>,
  excerpt: Pick<GuideExcerpt, "side" | "start" | "end">,
): ReadonlyArray<DiffRow> {
  const lineOf = (row: DiffRow) =>
    excerpt.side === "new" ? row.newLine : row.oldLine;
  const inRange = (row: DiffRow) => {
    const line = lineOf(row);
    return line !== null && line >= excerpt.start && line <= excerpt.end;
  };
  let first = rows.findIndex(inRange);
  if (first === -1) return [];
  let last = rows.findLastIndex(inRange);
  const sameHunk = (index: number, anchor: number) =>
    rows[index]?.hunk === rows[anchor]?.hunk;
  if (excerpt.side === "new" && rows[first]?.kind === "addition") {
    while (
      first > 0 &&
      rows[first - 1]?.kind === "deletion" &&
      sameHunk(first - 1, first)
    ) {
      first -= 1;
    }
  }
  if (excerpt.side === "old" && rows[last]?.kind === "deletion") {
    while (
      last < rows.length - 1 &&
      rows[last + 1]?.kind === "addition" &&
      sameHunk(last + 1, last)
    ) {
      last += 1;
    }
  }
  return rows.slice(first, last + 1);
}

// The host already splits the diff by file. Never substitute a similarly named
// patch or fetch surrounding repository contents to fill in a missing hunk.
export function guideRows(file: GuideFile): readonly DiffRow[] {
  if (file.patch.length > 512 * 1024 || file.added + file.removed > 10_000)
    return [];
  try {
    const matches = parsePatchFiles(file.patch).flatMap((patch) => patch.files);
    const match = matches.length === 1 ? matches[0] : undefined;
    if (!match || match.name !== file.path || match.hunks.length > 1000)
      return [];
    let count = 0;
    for (const hunk of match.hunks) {
      count += hunk.additionCount + hunk.deletionCount;
      if (count > 32_000) return [];
    }
    return fileDiffRows(match);
  } catch {
    return [];
  }
}

export function firstChange(rows: readonly DiffRow[]) {
  const start = rows.findIndex((row) => row.kind !== "context");
  if (start < 0) return [];
  const hunk = rows[start]!.hunk;
  return rows
    .slice(Math.max(0, start - 2), start + 23)
    .filter((row) => row.hunk === hunk);
}
