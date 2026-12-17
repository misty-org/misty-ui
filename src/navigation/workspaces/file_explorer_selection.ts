// From Orca 298e0587 file-explorer-selection.ts and file-explorer-batch-deletion.ts.
// MIT, Copyright (c) 2026 Lovecast Inc. See NOTICE.
export type FileExplorerSelectionState = {
  activePath: string | null;
  anchorPath: string | null;
  selectedPaths: Set<string>;
};

export type FileExplorerSelectionMode =
  "replace" | "toggle" | "range" | "additive-range";

export type FileExplorerSelectionModifiers = {
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
};

export function isFileExplorerSecondaryClick(
  event: Pick<MouseEvent, "button" | "ctrlKey">,
  isMac = typeof navigator !== "undefined" &&
    navigator.userAgent.includes("Mac"),
): boolean {
  return event.button !== 0 || (isMac && event.ctrlKey);
}

export function createEmptyFileExplorerSelection(): FileExplorerSelectionState {
  return {
    activePath: null,
    anchorPath: null,
    selectedPaths: new Set(),
  };
}

export function createSingleFileExplorerSelection(
  path: string | null,
): FileExplorerSelectionState {
  return {
    activePath: path,
    anchorPath: path,
    selectedPaths: path ? new Set([path]) : new Set(),
  };
}

export function getFileExplorerSelectionMode(
  modifiers: FileExplorerSelectionModifiers,
  isMac: boolean,
): FileExplorerSelectionMode {
  const hasToggleModifier = isMac ? modifiers.metaKey : modifiers.ctrlKey;
  if (modifiers.shiftKey && hasToggleModifier) {
    return "additive-range";
  }
  if (modifiers.shiftKey) {
    return "range";
  }
  if (hasToggleModifier) {
    return "toggle";
  }
  return "replace";
}

function firstSelectedPathInTreeOrder(
  selectedPaths: Set<string>,
  orderedPaths: readonly string[],
): string | null {
  return orderedPaths.find((path) => selectedPaths.has(path)) ?? null;
}

function getRangePaths(
  orderedPaths: readonly string[],
  anchorPath: string | null,
  targetPath: string,
): string[] {
  const targetIndex = orderedPaths.indexOf(targetPath);
  const anchorIndex = anchorPath ? orderedPaths.indexOf(anchorPath) : -1;
  if (targetIndex === -1 || anchorIndex === -1) {
    return [targetPath];
  }

  const start = Math.min(anchorIndex, targetIndex);
  const end = Math.max(anchorIndex, targetIndex);
  return orderedPaths.slice(start, end + 1);
}

export function updateFileExplorerSelection(
  current: FileExplorerSelectionState,
  orderedPaths: readonly string[],
  targetPath: string,
  mode: FileExplorerSelectionMode,
): FileExplorerSelectionState {
  if (mode === "replace") {
    return createSingleFileExplorerSelection(targetPath);
  }

  if (mode === "toggle") {
    const selectedPaths = new Set(current.selectedPaths);
    if (selectedPaths.has(targetPath)) {
      selectedPaths.delete(targetPath);
    } else {
      selectedPaths.add(targetPath);
    }

    const activePath = selectedPaths.has(targetPath)
      ? targetPath
      : firstSelectedPathInTreeOrder(selectedPaths, orderedPaths);
    return {
      activePath,
      anchorPath: activePath,
      selectedPaths,
    };
  }

  const rangeAnchor =
    current.anchorPath && orderedPaths.includes(current.anchorPath)
      ? current.anchorPath
      : targetPath;
  const rangePaths = getRangePaths(orderedPaths, rangeAnchor, targetPath);
  const selectedPaths =
    mode === "additive-range"
      ? new Set(current.selectedPaths)
      : new Set<string>();
  for (const path of rangePaths) {
    selectedPaths.add(path);
  }

  return {
    activePath: targetPath,
    anchorPath: rangeAnchor,
    selectedPaths,
  };
}

export interface WorkspaceFileChoice {
  relative: string;
  isDir: boolean;
  expected?: string;
}
export type WorkspaceFileBatch =
  "open" | "copyRelative" | "copyAbsolute" | "duplicate" | "trash";
export type PrepareWorkspaceFileBatch = (
  action: WorkspaceFileBatch,
  items: readonly WorkspaceFileChoice[],
) => () => Promise<void>;

// Use the exact root-relative spelling supplied by the host. The mutation
// service rejects ambiguous case or normalization aliases before dispatch.
export function selectDeletionRoots(items: readonly WorkspaceFileChoice[]) {
  const folders = items.filter((item) => item.isDir);
  return items.filter(
    (item) =>
      !folders.some(
        (parent) =>
          item !== parent && item.relative.startsWith(parent.relative + "/"),
      ),
  );
}
