// Adapted from T3 Code workflowInbox.logic.ts (3230a8a3).
// Copyright (c) 2026 T3 Tools Inc. MIT, see NOTICE.
export interface WorkflowInboxRow {
  key: string;
  runId: string;
  workflow: string;
  title: string;
  askedAt: string;
  destination: string;
  stepNames: readonly string[];
  kind: string;
  pending?: string;
}

export type WorkflowInboxSort = "oldest" | "newest";
export interface WorkflowInboxFilter {
  readonly text: string;
  readonly kind: string | null;
  readonly sort: WorkflowInboxSort;
}

const matchesText = (row: WorkflowInboxRow, text: string) => {
  const words = text.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = [
    row.pending ?? "",
    row.title,
    row.workflow,
    row.destination,
    ...row.stepNames,
  ]
    .join(" ")
    .toLowerCase();
  return words.every((word) => haystack.includes(word));
};

/** All runs as shown: in the order given, narrowed by the filter's words. */
export function workflowInboxRunList(
  rows: ReadonlyArray<WorkflowInboxRow>,
  text: string,
): ReadonlyArray<WorkflowInboxRow> {
  return rows.filter((row) => matchesText(row, text));
}

/**
 * The queue as shown: `open` rows plus the rows answered this session, which keep their place so
 * the rows around them do not move when one is resolved.
 */
export function workflowInboxQueue(
  open: ReadonlyArray<WorkflowInboxRow>,
  answered: ReadonlyArray<WorkflowInboxRow>,
  filter: WorkflowInboxFilter,
): ReadonlyArray<WorkflowInboxRow> {
  const openKeys = new Set(open.map((row) => row.key));
  const rows = [...open, ...answered.filter((row) => !openKeys.has(row.key))];
  const matches = (row: WorkflowInboxRow) =>
    (filter.kind === null || row.kind === filter.kind) &&
    matchesText(row, filter.text);
  const direction = filter.sort === "oldest" ? 1 : -1;
  return rows
    .filter(matches)
    .sort(
      (left, right) =>
        direction * left.askedAt.localeCompare(right.askedAt) ||
        left.key.localeCompare(right.key),
    );
}

/**
 * Where the selection goes once `from` is resolved: the next open row after it in the queue as
 * shown, else the nearest open one before it, else nowhere (the queue is clear).
 */
export function workflowInboxNext(
  queue: ReadonlyArray<WorkflowInboxRow>,
  from: string,
  isOpen: (key: string) => boolean,
): string | null {
  const at = queue.findIndex((row) => row.key === from);
  if (at === -1) return queue.find((row) => isOpen(row.key))?.key ?? null;
  const after = queue.slice(at + 1).find((row) => isOpen(row.key));
  if (after !== undefined) return after.key;
  return queue.slice(0, at).findLast((row) => isOpen(row.key))?.key ?? null;
}

/** The open row `step` rows away from `from`, skipping answered ones; stays put at either end. */
export function workflowInboxStep(
  queue: ReadonlyArray<WorkflowInboxRow>,
  from: string | null,
  step: 1 | -1,
  isOpen: (key: string) => boolean,
): string | null {
  const openRows = queue.filter((row) => isOpen(row.key) || row.key === from);
  if (openRows.length === 0) return null;
  const at = from === null ? -1 : openRows.findIndex((row) => row.key === from);
  if (at === -1)
    return (step === 1 ? openRows[0] : openRows.at(-1))?.key ?? null;
  const next = Math.min(openRows.length - 1, Math.max(0, at + step));
  return openRows[next]?.key ?? null;
}

// Adapted from buildWorkflowFeed in T3 Code packages/client-runtime/src/workflows.ts
// at 3230a8a3. Copyright (c) 2026 T3 Tools Inc. MIT, see NOTICE.
// Only the queue is known here. Group by declared branch, never inferred time.
export function workflowBranchFeed<T extends { branch?: number }>(
  steps: readonly T[],
) {
  const rows: { branch?: number; steps: T[]; first: number }[] = [];
  let together: T[] = [];
  let first = 0;
  const flush = () => {
    if (together.length)
      rows.push({ branch: together[0]!.branch, steps: together, first });
    first += together.length;
    together = [];
  };
  for (const step of steps) {
    if (together.length && together[0]?.branch !== step.branch) flush();
    together.push(step);
  }
  flush();
  return rows;
}
