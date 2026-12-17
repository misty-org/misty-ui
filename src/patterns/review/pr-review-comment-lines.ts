// Adapted from Orca's src/main/github/pull-requests/files/pr-review-comment-lines.ts.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
const HUNK_HEADER_RE = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/;

export function reviewLines(patch: string, left: boolean) {
  const lines = new Map<
    number,
    { hunk: number; text: string; changed: boolean }
  >();
  let nextLine = 0;
  let remaining = 0;
  let hunk = 0;
  for (const line of patch.split("\n")) {
    const header = HUNK_HEADER_RE.exec(line);
    if (header) {
      nextLine = Number(header[left ? 1 : 3]);
      remaining = Number(header[left ? 2 : 4] ?? 1);
      hunk++;
      continue;
    }
    // +++ and --- inside a hunk are code. A no-newline marker isn't.
    const changed = line.startsWith(left ? "-" : "+");
    if (
      remaining <= 0 ||
      nextLine < 1 ||
      nextLine > 0x7fffffff ||
      (!changed && !line.startsWith(" "))
    )
      continue;
    lines.set(nextLine++, { hunk, changed, text: line.slice(1) });
    remaining--;
  }
  return lines;
}

export function getPRReviewCommentLineNumbersFromPatch(patch?: string) {
  return [...reviewLines(patch ?? "", false).keys()];
}

export function reviewExcerpt(
  lines: ReturnType<typeof reviewLines>,
  first: number,
  last: number,
) {
  const start = lines.get(first);
  if (
    !start ||
    !Number.isInteger(last) ||
    first > last ||
    last - first >= lines.size ||
    start.hunk !== lines.get(last)?.hunk
  )
    return;
  const excerpt: string[] = [];
  for (let i = first; i <= last; i++) {
    const line = lines.get(i);
    if (!line || line.hunk !== start.hunk) return;
    excerpt.push(line.text);
  }
  return excerpt.join("\n");
}
