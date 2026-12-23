import {
  parseDiffFromFile,
  parsePatchFiles,
  type FileDiffMetadata,
  type Hunk,
} from "@pierre/diffs";
import type { DiffFile, DiffInput } from "./diff_input";
import { withoutTrimChanges } from "./review/combined_diff_display";

// What a diff is, without drawing it. The desktop and the phone both read diffs with this.

/** Which side of a diff a line number counts on: the file before the change, or after it. */
export type DiffSide = "old" | "new";

/** One line of a diff, by its side and its number on that side. */
export interface DiffLineRef {
  side: DiffSide;
  line: number;
}

export function parseDiff(input: DiffInput, hideWhitespace: boolean): FileDiffMetadata | null {
  if ("patch" in input) {
    const files = parsePatchFiles(input.patch).flatMap((patch) => patch.files);
    const file = files.find((file) => file.name === input.path) ?? files[0];
    if (!file || !hideWhitespace) return file ?? null;
    // A CLI can supply the whole turn. Never let filtering one file silently
    // substitute another, or treat the next file header as changed code.
    for (const part of input.patch.split(/(?=^diff --git )/m)) {
      const patch = withoutTrimChanges(part);
      if (!patch) continue;
      const shown = parsePatchFiles(patch)
        .flatMap((entry) => entry.files)
        .find((candidate) => candidate.name === file.name);
      if (shown) return shown;
    }
    return null;
  }
  return parseDiffFromFile(
    input.before == null ? null : { name: input.previousPath ?? input.path, contents: input.before },
    input.after == null ? null : { name: input.path, contents: input.after },
    { ignoreWhitespace: hideWhitespace },
  );
}

export function countLines(diff: FileDiffMetadata) {
  return diff.hunks.reduce(
    (sum, hunk) => ({ added: sum.added + hunk.additionLines, removed: sum.removed + hunk.deletionLines }),
    { added: 0, removed: 0 },
  );
}

/** The last line a hunk changes, where its own buttons go. */
export function hunkEnd(hunk: Hunk): DiffLineRef {
  let next = hunk.additionStart;
  let prev = hunk.deletionStart;
  let end: DiffLineRef = { side: "new", line: hunk.additionStart + Math.max(hunk.additionCount - 1, 0) };
  for (const part of hunk.hunkContent) {
    if (part.type === "context") {
      next += part.lines;
      prev += part.lines;
      continue;
    }
    end = part.additions > 0
      ? { side: "new", line: next + part.additions - 1 }
      : { side: "old", line: prev + part.deletions - 1 };
    next += part.additions;
    prev += part.deletions;
  }
  return end;
}

/** A hunk that was cut short, such as the lines a review comment hangs from, with its counts made true. */
export function wholeHunk(hunk: string): string {
  const [head = "", ...lines] = hunk.replace(/\n$/, "").split("\n");
  const [, before, after, rest = ""] = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@(.*)$/.exec(head) ?? [];
  if (!before || !after) return hunk;
  const count = (mark: string) => lines.filter((line) => !line.startsWith(mark) && !line.startsWith("\\")).length;
  return [`@@ -${before},${count("+")} +${after},${count("-")} @@${rest}`, ...lines, ""].join("\n");
}

/**
 * The file after a change with one of its hunks put back as it was before, by the hunk's index as
 * `DiffView` numbers them (its `hunkActions` get the same index): for a Revert on a hunk. The caller
 * writes the text it returns.
 */
export function revertHunk(
  path: string,
  before: string,
  after: string,
  hunk: number,
  hideWhitespace = false,
): string {
  const diff = parseDiff({ path, before, after }, hideWhitespace);
  const found = diff?.hunks[hunk];
  if (!found) return after;
  const lines = (text: string) => text.split(/(?<=\n)/).filter((line, index, all) => line || index < all.length - 1);
  const old = lines(before);
  const next = lines(after);
  if (hideWhitespace) {
    // Ignored edits can precede this hunk or sit inside its context. Use the
    // displayed hunk coordinates and leave those unreviewed lines intact.
    for (const part of [...found.hunkContent].reverse()) {
      if (part.type === "context") continue;
      next.splice(
        part.additionLineIndex,
        part.additions,
        ...old.slice(part.deletionLineIndex, part.deletionLineIndex + part.deletions),
      );
    }
    return next.join("");
  }
  const from = found.additionCount ? found.additionStart - 1 : found.additionStart;
  const take = found.deletionCount ? found.deletionStart - 1 : found.deletionStart;
  next.splice(from, found.additionCount, ...old.slice(take, take + found.deletionCount));
  return next.join("");
}

/** The files a unified patch changes, with the lines each added and removed, for DiffFileList. */
export function diffFilesFromPatch(patch: string): DiffFile[] {
  return parsePatchFiles(patch)
    .flatMap((parsed) => parsed.files)
    .map((file) => ({ path: file.name, previousPath: file.prevName, ...countLines(file) }));
}

/** A line of a diff in one column, or the place where unchanged lines are left out. */
export type DiffRow =
  | {
      kind: "context" | "added" | "removed";
      /** Its number before the change, and after it. */
      old?: number;
      new?: number;
      text: string;
      /** The line in parts, where only some of it changed. */
      parts?: { text: string; changed: boolean }[];
    }
  | { kind: "gap"; lines: number };

/** What is left of a line once its start and its end, which didn't change, are set aside at a word's edge. */
function changedParts(before: string, after: string) {
  const most = Math.min(before.length, after.length);
  const word = /\w/;
  let start = 0;
  while (start < most && before[start] === after[start]) start += 1;
  while (start > 0 && word.test(before[start - 1]!) && (word.test(before[start] ?? "") || word.test(after[start] ?? ""))) start -= 1;
  let end = 0;
  while (end < most - start && before.at(-1 - end) === after.at(-1 - end)) end += 1;
  while (end > 0 && word.test(before.at(-end)!) && (word.test(before.at(-1 - end) ?? "") || word.test(after.at(-1 - end) ?? ""))) end -= 1;
  // Two lines with little in common read better as a line that went and a line that came.
  if ((before.slice(0, start) + before.slice(before.length - end)).trim().length * 3 < Math.max(before.trim().length, after.trim().length))
    return undefined;
  const split = (line: string) =>
    [
      { text: line.slice(0, start), changed: false },
      { text: line.slice(start, line.length - end), changed: true },
      { text: line.slice(line.length - end), changed: false },
    ].filter((part) => part.text);
  return { before: split(before), after: split(after) };
}

const lineText = (lines: readonly string[], at: number) => (lines[at] ?? "").replace(/\r?\n$/, "");

/** A diff's lines in one column, as a narrow screen shows them. */
export function diffRows(diff: FileDiffMetadata): DiffRow[] {
  const rows: DiffRow[] = [];
  for (const hunk of diff.hunks) {
    if (hunk.collapsedBefore > 0) rows.push({ kind: "gap", lines: hunk.collapsedBefore });
    let next = hunk.additionStart;
    let prev = hunk.deletionStart;
    for (const part of hunk.hunkContent) {
      if (part.type === "context") {
        for (let i = 0; i < part.lines; i += 1)
          rows.push({ kind: "context", old: prev++, new: next++, text: lineText(diff.additionLines, part.additionLineIndex + i) });
        continue;
      }
      const removed = Array.from({ length: part.deletions }, (_, i) => lineText(diff.deletionLines, part.deletionLineIndex + i));
      const added = Array.from({ length: part.additions }, (_, i) => lineText(diff.additionLines, part.additionLineIndex + i));
      const pairs = removed.length === added.length ? removed.map((text, i) => changedParts(text, added[i] ?? "")) : [];
      removed.forEach((text, i) => rows.push({ kind: "removed", old: prev++, text, parts: pairs[i]?.before }));
      added.forEach((text, i) => rows.push({ kind: "added", new: next++, text, parts: pairs[i]?.after }));
    }
  }
  return rows;
}
