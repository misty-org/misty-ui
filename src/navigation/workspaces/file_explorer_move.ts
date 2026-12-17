// Adapted from Orca 298e0587 useFileExplorerMoveDrop and
// file-explorer-batch-deletion. MIT © 2026 Lovecast Inc. See NOTICE.
import {
  selectDeletionRoots,
  type WorkspaceFileChoice,
} from "./file_explorer_selection";
import type { WorkspaceFileEntry } from "./WorkspaceFileTree";

export type PrepareWorkspaceFileMove = (
  items: readonly WorkspaceFileChoice[],
) => (destination: string, destinationRevision?: string) => Promise<void>;

export type Folder = { relative: string; expected?: string };
export const rootFolder: Folder = { relative: "" };
export type MoveReview = {
  items: readonly WorkspaceFileChoice[];
  folders: Folder[];
  revision: string;
  submit: ReturnType<PrepareWorkspaceFileMove>;
};

const normalize = (path: string) => path.normalize("NFC").toLowerCase();
const basename = (path: string) => path.slice(path.lastIndexOf("/") + 1);

function validPath(path: string) {
  return path
    .split("/")
    .every(
      (part) =>
        part &&
        part !== "." &&
        part !== ".." &&
        part.toLowerCase() !== ".git" &&
        !/[:\\\p{Cc}\p{Cf}]/u.test(part),
    );
}

export function moveLimit(items: readonly WorkspaceFileChoice[]) {
  if (!items.length || items.length > 50) return "Choose up to 50 items.";
  if (items.some((item) => !item.expected?.trim() || !validPath(item.relative)))
    return "Refresh files to verify all selected items.";
  const roots = selectDeletionRoots(items);
  if (
    new Set(roots.map((root) => normalize(basename(root.relative)))).size !==
    roots.length
  )
    return "Choose items with different names to move them together.";
}

export function cannotEnter(
  items: readonly WorkspaceFileChoice[],
  folder: Folder,
) {
  if (!folder.relative) return;
  if (!folder.expected?.trim() || !validPath(folder.relative))
    return "Refresh files to verify the destination folder.";
  const dir = normalize(folder.relative);
  if (
    items.some(
      (item) =>
        item.isDir &&
        (dir === normalize(item.relative) ||
          dir.startsWith(normalize(item.relative) + "/")),
    )
  ) {
    return "A folder can’t move into itself or its subfolders.";
  }
}

export function moveConflict(
  roots: readonly WorkspaceFileChoice[],
  folder: Folder,
  entries?: readonly WorkspaceFileEntry[],
) {
  const invalid = cannotEnter(roots, folder);
  if (invalid) return invalid;
  for (const root of roots) {
    const parent = root.relative.split("/").slice(0, -1).join("/");
    if (normalize(parent) === normalize(folder.relative))
      return "Choose a different folder. An item is already here.";
  }
  if (entries) {
    const names = new Set(entries.map((item) => normalize(item.name)));
    const clash = roots.find((item) =>
      names.has(normalize(basename(item.relative))),
    );
    if (clash)
      return (
        "An item named “" + basename(clash.relative) + "” already exists here."
      );
  }
}
