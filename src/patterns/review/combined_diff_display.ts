// Orca's display limits and whitespace preference, applied to a read-only unified patch.
import { getLargeDiffRenderLimitFromCounts } from "./source-control/diff/large-diff-render-limit";

export function largePatch(patch: string, added: number, removed: number) {
  return getLargeDiffRenderLimitFromCounts({
    originalLineCount: removed,
    modifiedLineCount: added,
    originalCharacterCount: 0,
    modifiedCharacterCount: patch.length,
  }).limited;
}

// Monaco compares the two source models. Our Git service returns unified
// hunks. Convert paired whitespace-only edits to context on a display copy.
// This preserves both line counters and keeps the actual patch untouched.
export function withoutTrimChanges(patch: string): string | null {
  const rows = patch.split("\n");
  const shown: string[] = [];
  let hunk = false,
    hasEdit = false;
  for (let i = 0; i < rows.length;) {
    const row = rows[i]!;
    if (row.startsWith("@@ ")) hunk = true;
    if (!hunk || !row.startsWith("-")) {
      if (hunk && row.startsWith("+")) hasEdit = true;
      shown.push(row);
      i++;
      continue;
    }
    const start = i;
    while (rows[i]?.startsWith("-")) i++;
    const mid = i;
    while (rows[i]?.startsWith("+")) i++;
    const paired = mid - start === i - mid && !rows[i]?.startsWith("\\");
    // Emit each run as deletions followed by insertions. Interleaving them
    // line by line breaks split alignment, especially for a run with no
    // whitespace-only pairs.
    let from = start;
    const flush = (end: number) => {
      if (end > from || !paired) hasEdit = true;
      for (let j = from; j < end; j++) shown.push(rows[j]!);
      const rightEnd = paired ? mid + end - start : i;
      for (let j = mid + from - start; j < rightEnd; j++) shown.push(rows[j]!);
    };
    if (paired) {
      for (let j = start; j < mid; j++) {
        const left = rows[j]!.slice(1);
        const right = rows[mid + j - start]!.slice(1);
        if (left.trim() !== right.trim()) continue;
        flush(j);
        shown.push(" " + right);
        from = j + 1;
      }
    }
    flush(mid);
  }
  return !hunk || hasEdit ? shown.join("\n") : null;
}

export function patchSummary(
  patch: string,
  previousPath?: string | null,
): string | undefined {
  if (/^@@ /m.test(patch)) return;
  if (/^(?:Binary files |GIT binary patch)/m.test(patch))
    return "Binary file changed";
  const oldMode = /^old mode (\d+)/m.exec(patch)?.[1];
  const newMode = /^new mode (\d+)/m.exec(patch)?.[1];
  if (oldMode && newMode)
    return `File mode changed from ${oldMode} to ${newMode}`;
  if (previousPath)
    return (
      (/^copy from /m.test(patch) ? "Copied from " : "Renamed from ") +
      previousPath
    );
  if (/^new file mode /m.test(patch)) return "Empty file added";
  if (/^deleted file mode /m.test(patch)) return "Empty file deleted";
  return "No text preview available";
}
