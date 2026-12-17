// T3 Code 3230a8a3 pullRequestReviewGuide.ts, reviewGuideTour.ts and
// pullRequestReviewGuideNormalize.ts. MIT © 2026 T3 Tools Inc. See NOTICE.
// A reviewed reply can name paths and lines, never supply code or commands.
import { guideRows } from "./guide_excerpts";
export interface GuideFile {
  path: string;
  added: number;
  removed: number;
  previousPath?: string | null;
  patch: string;
}
export type GuideReference = { number: number; headSha: string };
export interface GuideExcerpt {
  path: string;
  side: "new" | "old";
  start: number;
  end: number;
  caption: string;
}
type FileNote = { path: string; note?: string };
type LineNote = { path: string; title: string; line: number; body: string };
const labels = {
  tradeoff: "A tradeoff to weigh",
  contract: "A contract to check",
  product: "A product call",
  risk: "A risk to judge",
  accessibility: "An accessibility call",
};
export interface GuideStop {
  title: string;
  summary: string;
  attention?: { label: string; note: string };
  excerpts: GuideExcerpt[];
  files: FileNote[];
  notes: LineNote[];
  questions: string[];
}

export function stepTourPosition(
  current: number,
  delta: 1 | -1,
  stopCount: number,
) {
  return Math.max(Math.min(current + delta, stopCount - 1), 0);
}
export function stopFilePaths(stop: GuideStop) {
  return [
    ...new Set([...stop.excerpts, ...stop.files].map(({ path }) => path)),
  ];
}
export function noteMarker(index: number) {
  return index < 26 ? String.fromCharCode(65 + index) : String(index + 1);
}
export function fileTour(files: readonly GuideFile[]): GuideStop[] {
  return files.map(({ path, previousPath }) => ({
    title: path.split("/").at(-1) || path,
    summary:
      previousPath && previousPath !== path
        ? "Renamed from " + previousPath
        : "",
    files: [{ path }],
    excerpts: [],
    notes: [],
    questions: [],
  }));
}

function invalid(): never {
  throw Error("Check the guide format, paths and lines against this diff.");
}
function record(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) invalid();
  return value as Record<string, unknown>;
}
function list(value: unknown, limit = 12) {
  if (value === undefined) return [] as unknown[];
  if (!Array.isArray(value) || value.length > limit) invalid();
  return value as unknown[];
}
function prose(value: unknown, required = false, max = 2048): string {
  if (value === undefined && !required) return "";
  if (
    typeof value !== "string" ||
    value.length > max ||
    /[\p{Bidi_Control}]/u.test(value) ||
    (required && !value.trim())
  )
    invalid();
  return value.trim();
}
function line(value: unknown) {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 1 ||
    value > 0x7fffffff
  )
    invalid();
  return value;
}

const MAX_EXCERPT_LINES = 25;
function mergeExcerpts(
  excerpts: ReadonlyArray<GuideExcerpt>,
): Array<GuideExcerpt> {
  let merged: Array<GuideExcerpt> = [];
  for (const excerpt of excerpts) {
    const touches = (other: GuideExcerpt) =>
      other.path === excerpt.path &&
      other.side === excerpt.side &&
      other.start <= excerpt.end + 1 &&
      excerpt.start <= other.end + 1;
    // An excerpt can bridge several earlier ones; fold them all into the first.
    const group = merged.filter(touches);
    const first = group[0];
    if (first === undefined) {
      merged.push(excerpt);
      continue;
    }
    const combined = {
      ...first,
      start: Math.min(excerpt.start, ...group.map((other) => other.start)),
      end: Math.max(excerpt.end, ...group.map((other) => other.end)),
      caption: group.find((other) => other.caption)?.caption ?? excerpt.caption,
    };
    merged = merged.flatMap((other) =>
      other === first ? [combined] : touches(other) ? [] : [other],
    );
  }
  return merged.map((excerpt) => ({
    ...excerpt,
    end: Math.min(excerpt.end, excerpt.start + MAX_EXCERPT_LINES - 1),
  }));
}

// Match actual row coordinates on one side of the patch. Clamp each excerpt
// to real hunks, so a gap or an out-of-range model citation never invents code.
export function parseGuide(
  raw: string,
  ref: GuideReference,
  files: readonly GuideFile[],
): GuideStop[] {
  if (raw.length > 64 * 1024) invalid();
  const value = record(
    JSON.parse(raw.trim().replace(/^```(?:json)?\s+([\s\S]*)\s+```$/i, "$1")),
  );
  if (value.number !== ref.number || value.headSha !== ref.headSha)
    throw Error("This guide belongs to a different request or revision.");
  const byPath = new Map(files.map((file) => [file.path, file]));
  if (byPath.size !== files.length) invalid();
  const pathOf = (path: unknown) => {
    if (
      typeof path !== "string" ||
      !byPath.has(path) ||
      /[\p{Bidi_Control}\p{Cc}]/u.test(path)
    )
      invalid();
    return path;
  };
  const patches = new Map<string, ReturnType<typeof guideRows>>();
  let parsedBytes = 0;
  const shaped = list(value.stops, 64).map((input): GuideStop => {
    const stop = record(input);
    const attention = stop.attention == null ? null : record(stop.attention);
    if (
      attention &&
      (typeof attention.kind !== "string" ||
        !Object.hasOwn(labels, attention.kind))
    )
      invalid();
    const excerpts = mergeExcerpts(
      list(stop.excerpts).flatMap((raw) => {
        const item = record(raw);
        const path = pathOf(item.path);
        const side = item.side;
        if (side !== "new" && side !== "old") invalid();
        const first = line(item.start),
          last = line(item.end);
        const start = Math.min(first, last),
          end = Math.max(first, last);
        if (!patches.has(path)) {
          const file = byPath.get(path)!;
          parsedBytes += file.patch.length;
          if (parsedBytes > 4 * 1024 * 1024) invalid();
          patches.set(path, guideRows(file));
        }
        const clipped: GuideExcerpt[] = [];
        let hunk = -1;
        for (const row of patches.get(path)!) {
          const n = side === "new" ? row.newLine : row.oldLine;
          if (n === null || n < start || n > end) continue;
          if (hunk !== row.hunk) {
            hunk = row.hunk;
            if (clipped.length === 12) invalid();
            clipped.push({
              path,
              side,
              start: n,
              end: n,
              caption: clipped.length ? "" : prose(item.caption),
            });
          } else clipped.at(-1)!.end = n;
        }
        if (!clipped.length) invalid();
        return clipped;
      }),
    );
    if (excerpts.length > 12) invalid();
    return {
      title: prose(stop.title, true, 160),
      summary: prose(stop.summary),
      attention: attention
        ? {
            label: labels[attention.kind as keyof typeof labels],
            note: prose(attention.note, true),
          }
        : undefined,
      excerpts,
      files: list(stop.files, 100).map((file) => {
        const item = record(file);
        return { path: pathOf(item.path), note: prose(item.note) };
      }),
      notes: list(stop.notes, 26)
        .map((v) => {
          const item = record(v);
          return {
            path: pathOf(item.path),
            line: line(item.line),
            title: prose(item.title, true, 160),
            body: prose(item.body),
          };
        })
        .filter((note) =>
          excerpts.some(
            (e) =>
              e.path === note.path &&
              e.start <= note.line &&
              note.line <= e.end,
          ),
        ),
      questions: list(stop.questions, 8).map((q) => prose(q, true, 512)),
    };
  });
  const placed = new Set(
    shaped.flatMap((stop) => stop.excerpts.map((e) => e.path)),
  );
  for (const stop of shaped) {
    stop.files = stop.files.filter(({ path }) => {
      if (placed.has(path)) return false;
      placed.add(path);
      return true;
    });
  }
  if (!placed.size) invalid();
  const other = files.filter(({ path }) => !placed.has(path));
  if (other.length)
    shaped.push({
      title: "Other files",
      summary: "Changed files the tour does not otherwise cover.",
      files: other.map(({ path }) => ({ path })),
      excerpts: [],
      notes: [],
      questions: [],
    });
  return shaped;
}
