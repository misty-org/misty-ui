// Adapted from Orca's sidebar/worktree-list/drag/worktree-manual-order.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
function appendWorktreeIds(target: string[], ids: readonly string[]): void {
  // Large workspace fleets can exceed V8’s push(...ids) argument limit.
  for (const id of ids) {
    target.push(id);
  }
}

function insertWorktreeIds(
  target: string[],
  index: number,
  ids: readonly string[],
): void {
  const tail = target.splice(index);
  appendWorktreeIds(target, ids);
  appendWorktreeIds(target, tail);
}

export function moveWorktreeIdsWithinGroup(
  groupIds: readonly string[],
  draggedIds: readonly string[],
  dropIndex: number,
): string[] {
  if (groupIds.length === 0 || draggedIds.length === 0) {
    return [...groupIds];
  }

  const groupIdSet = new Set(groupIds);
  const draggedSet = new Set<string>();
  const orderedDraggedIds: string[] = [];
  for (const id of draggedIds) {
    if (!groupIdSet.has(id) || draggedSet.has(id)) {
      continue;
    }
    draggedSet.add(id);
  }
  for (const id of groupIds) {
    if (draggedSet.has(id)) {
      orderedDraggedIds.push(id);
    }
  }
  if (orderedDraggedIds.length === 0) {
    return [...groupIds];
  }

  const boundedDropIndex = Math.max(0, Math.min(groupIds.length, dropIndex));
  let removedBeforeDrop = 0;
  for (let i = 0; i < boundedDropIndex; i++) {
    const id = groupIds[i];
    if (id !== undefined && draggedSet.has(id)) {
      removedBeforeDrop++;
    }
  }

  const remaining = groupIds.filter((id) => !draggedSet.has(id));
  const insertAt = Math.max(
    0,
    Math.min(remaining.length, boundedDropIndex - removedBeforeDrop),
  );
  const next = remaining.slice();
  insertWorktreeIds(next, insertAt, orderedDraggedIds);
  return next;
}
