// Adapted from T3 Code apps/web/src/reviewCommentContext.ts, packages/shared/src/
// diffExcerpt.ts and reviewCommentFormat.ts at 3230a8a3. MIT © 2026 T3 Tools Inc.
import type { FileDiffMetadata } from "@pierre/diffs";

export interface DiffExcerptLine {
  readonly change: "context" | "add" | "delete";
  readonly oldLineNumber: number | null;
  readonly newLineNumber: number | null;
  /** Where the row sits on each side, including the side it does not consume. */
  readonly oldPosition: number;
  readonly newPosition: number;
  readonly content: string;
}

export function diffChangeMarker(change: DiffExcerptLine["change"]): string {
  if (change === "add") return "+";
  if (change === "delete") return "-";
  return " ";
}

function diffRange(
  lines: ReadonlyArray<DiffExcerptLine>,
  side: "old" | "new",
): { start: number; count: number } {
  const [numberKey, positionKey] =
    side === "old"
      ? (["oldLineNumber", "oldPosition"] as const)
      : (["newLineNumber", "newPosition"] as const);
  const count = lines.filter((line) => line[numberKey] !== null).length;
  const position = lines[0]?.[positionKey] ?? 1;
  // A side with no lines names the line before the change, as unified diffs do.
  return { start: count === 0 ? position - 1 : position, count };
}

/**
 * Formats selected diff rows as a unified diff. A selection can span hunks whose gap is not
 * loaded, so each run of consecutive lines gets its own header to keep the line numbers.
 */
export function formatDiffExcerpt(
  lines: ReadonlyArray<DiffExcerptLine>,
): string {
  const runs: DiffExcerptLine[][] = [];
  let previous: DiffExcerptLine | undefined;
  for (const line of lines) {
    const run = runs.at(-1);
    if (
      !run ||
      !previous ||
      line.oldPosition !==
        previous.oldPosition + (previous.oldLineNumber === null ? 0 : 1) ||
      line.newPosition !==
        previous.newPosition + (previous.newLineNumber === null ? 0 : 1)
    ) {
      runs.push([line]);
    } else {
      run.push(line);
    }
    previous = line;
  }
  return runs
    .flatMap((run) => {
      const oldRange = diffRange(run, "old");
      const newRange = diffRange(run, "new");
      return [
        `@@ -${oldRange.start},${oldRange.count} +${newRange.start},${newRange.count} @@`,
        ...run.map((line) => `${diffChangeMarker(line.change)}${line.content}`),
      ];
    })
    .join("\n");
}

function stripTrailingNewline(value: string): string {
  return value.endsWith("\n") ? value.slice(0, -1) : value;
}

export function reviewHunkExcerpt(
  fileDiff: FileDiffMetadata,
  hunkIndex: number,
): string {
  const hunk = fileDiff.hunks[hunkIndex];
  if (!hunk) return "";
  const rows: DiffExcerptLine[] = [];
  // A side with no lines names the line before the hunk.
  let oldLineNumber = hunk.deletionStart + (hunk.deletionCount === 0 ? 1 : 0);
  let newLineNumber = hunk.additionStart + (hunk.additionCount === 0 ? 1 : 0);
  let deletionLineIndex = hunk.deletionLineIndex;
  let additionLineIndex = hunk.additionLineIndex;

  for (const segment of hunk.hunkContent) {
    if (segment.type === "context") {
      for (let index = 0; index < segment.lines; index += 1) {
        rows.push({
          change: "context",
          oldLineNumber,
          newLineNumber,
          oldPosition: oldLineNumber,
          newPosition: newLineNumber,
          content: stripTrailingNewline(
            fileDiff.additionLines[additionLineIndex] ??
              fileDiff.deletionLines[deletionLineIndex] ??
              "",
          ),
        });
        oldLineNumber += 1;
        newLineNumber += 1;
        deletionLineIndex += 1;
        additionLineIndex += 1;
      }
      continue;
    }

    for (let index = 0; index < segment.deletions; index += 1) {
      rows.push({
        change: "delete",
        oldLineNumber,
        newLineNumber: null,
        oldPosition: oldLineNumber,
        newPosition: newLineNumber,
        content: stripTrailingNewline(
          fileDiff.deletionLines[deletionLineIndex] ?? "",
        ),
      });
      oldLineNumber += 1;
      deletionLineIndex += 1;
    }

    for (let index = 0; index < segment.additions; index += 1) {
      rows.push({
        change: "add",
        oldLineNumber: null,
        newLineNumber,
        oldPosition: oldLineNumber,
        newPosition: newLineNumber,
        content: stripTrailingNewline(
          fileDiff.additionLines[additionLineIndex] ?? "",
        ),
      });
      newLineNumber += 1;
      additionLineIndex += 1;
    }
  }

  return formatDiffExcerpt(rows);
}
const REVIEW_COMMENT_TRUNCATION_MARKER = "\n… truncated …";
function sliceSurrogateSafe(value: string, max: number): string {
  if (value.length <= max) return value;
  let end = Math.max(0, max);
  const last = value.charCodeAt(end - 1);
  if (last >= 0xd800 && last <= 0xdbff) end -= 1;
  return value.slice(0, end);
}

export function clampReviewCommentText(value: string, max: number): string {
  if (value.length <= max) return value;
  const prefixMax = Math.max(0, max - REVIEW_COMMENT_TRUNCATION_MARKER.length);
  return `${sliceSurrogateSafe(value, prefixMax)}${REVIEW_COMMENT_TRUNCATION_MARKER}`;
}

export function formatReviewCommentFence(
  language: string,
  contents: string,
): string {
  const longestBacktickRun = Math.max(
    0,
    ...Array.from(contents.matchAll(/`+/g), (match) => match[0].length),
  );
  const fence = "`".repeat(Math.max(3, longestBacktickRun + 1));
  return [`${fence}${language}`, contents.trimEnd(), fence].join("\n");
}

export function formatTurnReviewComment(
  path: string,
  message: string,
  excerpt?: string,
) {
  return [
    "Review of " + JSON.stringify(path),
    excerpt &&
      formatReviewCommentFence("diff", clampReviewCommentText(excerpt, 12000)),
    message.trim(),
  ]
    .filter(Boolean)
    .join("\n\n");
}
