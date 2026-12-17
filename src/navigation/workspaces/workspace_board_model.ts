// Adapted from Orca’s workspace-board. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import {
  type WorkspaceActivity,
  workspaceActivityLabel,
} from "./workspace_activity";
import {
  indexText,
  matchIndexed,
  parseBotSearchQuery,
} from "../workbench/sidebar_search";
import {
  workspaceStatuses,
  type WorkspaceEntry,
  type WorkspaceStatus,
  type WorkspaceProject,
} from "./workspace_model";
export const WORKSPACE_BOARD_COLUMN_WIDTH_DEFAULT = 308;
export const WORKSPACE_BOARD_COLUMN_WIDTH_MIN = 220;
export const WORKSPACE_BOARD_COLUMN_WIDTH_MAX = 520;
export const WORKSPACE_BOARD_COLUMN_WIDTH_STEP = 20;
export function clampWorkspaceBoardColumnWidth(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return WORKSPACE_BOARD_COLUMN_WIDTH_DEFAULT;
  }
  return Math.min(
    WORKSPACE_BOARD_COLUMN_WIDTH_MAX,
    Math.max(WORKSPACE_BOARD_COLUMN_WIDTH_MIN, Math.round(value)),
  );
}

/** Translate rendered to full-lane indexes; both lists must retain dragged IDs for removedBeforeDrop accounting. */
export function resolveFullLaneDropIndex(args: {
  fullLaneIds: readonly string[];
  renderedIds: readonly string[];
  filteredDropIndex: number;
}): number {
  const { fullLaneIds, renderedIds, filteredDropIndex } = args;
  // Equal counts can hide stale membership; only an identical lane needs no translation.
  if (isSameLane(fullLaneIds, renderedIds)) {
    return filteredDropIndex;
  }
  // An empty search result always reports zero; append to match document-drop behavior.
  if (renderedIds.length === 0) {
    return fullLaneIds.length;
  }

  if (filteredDropIndex <= 0) {
    // An unresolved head target must stay at the head rather than invert the gesture.
    return indexInFullLane(fullLaneIds, renderedIds[0]!, 0);
  }
  if (filteredDropIndex >= renderedIds.length) {
    const lastIndex = indexInFullLane(
      fullLaneIds,
      renderedIds.at(-1)!,
      fullLaneIds.length - 1,
    );
    return Math.min(fullLaneIds.length, lastIndex + 1);
  }
  return indexInFullLane(
    fullLaneIds,
    renderedIds[filteredDropIndex]!,
    fullLaneIds.length,
  );
}

function isSameLane(
  fullLaneIds: readonly string[],
  renderedIds: readonly string[],
): boolean {
  return (
    renderedIds.length === fullLaneIds.length &&
    renderedIds.every((worktreeId, index) => worktreeId === fullLaneIds[index])
  );
}

// Stale DOM IDs fall back to the intended end; raw -1 would clamp a tail drop to the head.
function indexInFullLane(
  fullLaneIds: readonly string[],
  worktreeId: string,
  fallbackIndex: number,
): number {
  const index = fullLaneIds.indexOf(worktreeId);
  return index === -1 ? fallbackIndex : index;
}

/** Orca board search shows printed metadata only. A large paste leaves the board intact. */
export function workspaceBoardLanes(
  entries: readonly WorkspaceEntry[],
  projects: readonly WorkspaceProject[],
  query: string,
  activity?: WorkspaceActivity,
) {
  const tooLarge =
    query.length > 2048 || new TextEncoder().encode(query).length > 2048;
  const parsed = tooLarge ? null : parseBotSearchQuery(query);
  const names = new Map(projects.map((project) => [project.id, project.name]));
  const lanes = workspaceStatuses.map((status) => {
    const all = entries.filter(
      (entry) => !entry.archived && entry.status === status.id,
    );
    const rows = parsed
      ? all.filter((entry) =>
          matchIndexed(
            indexText(
              [
                entry.name,
                entry.projectId && names.get(entry.projectId),
                status.label,
                activity?.get(entry.id)?.branch,
                workspaceActivityLabel(activity?.get(entry.id)?.sessions),
              ]
                .filter(Boolean)
                .join(" "),
            ),
            parsed,
          ),
        )
      : all;
    return { status, rows, all };
  });
  return { tooLarge, filtered: !!parsed, names, lanes };
}

export type WorkspaceBoardMove = (
  ids: readonly string[],
  to: WorkspaceStatus,
  beforeId: string | null,
) => void;

/** Resolve positions against the latest catalog so a delayed gesture never revives an archive. */
export function moveWorkspaceCards(
  entries: readonly WorkspaceEntry[],
  ids: readonly string[],
  to: WorkspaceStatus,
  beforeId: string | null,
  at: number,
): WorkspaceEntry[] {
  const moving = new Set(ids);
  const picked = entries.filter(
    (entry) => moving.has(entry.id) && !entry.archived,
  );
  const next = entries.filter(
    (entry) => !moving.has(entry.id) || entry.archived,
  );
  if (!picked.length || (beforeId && moving.has(beforeId))) return [...entries];
  const before = next.findIndex(
    (entry) => entry.id === beforeId && entry.status === to && !entry.archived,
  );
  let index = before;
  if (index < 0) {
    index = next.length;
    for (let i = next.length - 1; i >= 0; i--)
      if (next[i]?.status === to && !next[i]?.archived) {
        index = i + 1;
        break;
      }
  }
  next.splice(
    index,
    0,
    ...picked.map((entry) => ({ ...entry, status: to, lastActivityAt: at })),
  );
  return next;
}
