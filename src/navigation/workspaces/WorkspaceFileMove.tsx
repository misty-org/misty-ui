// Orca 298e0587 useFileExplorerMoveDrop, with an explicit review and
// an accessible folder picker for keyboard and context-menu moves.
import { useEffect, useRef, useState } from "react";
import { ArrowUp, FolderClosed, FolderRoot } from "lucide-react";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { SearchField } from "../../controls/SearchField";
import { ListRow } from "../../display/ListRow";
import { Text } from "../../display/Text";
import { PaneLoading } from "../../feedback/PaneLoading";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogFooter,
} from "../../overlays/Dialog";
import {
  cannotEnter,
  moveConflict,
  rootFolder,
  type Folder,
  type MoveReview,
} from "./file_explorer_move";
import { selectDeletionRoots } from "./file_explorer_selection";
import type {
  WorkspaceFileTreeProps,
  WorkspaceFileEntry,
} from "./WorkspaceFileTree";

export function WorkspaceFileMove({
  request,
  list,
  revision,
  close,
}: {
  request: MoveReview;
  list: WorkspaceFileTreeProps["list"];
  revision: string;
  close(done?: boolean): void;
}) {
  const [folders, setFolders] = useState(request.folders);
  const destination = folders.at(-1) ?? rootFolder;
  const [snapshot, setSnapshot] = useState<{
    folder: Folder;
    entries?: readonly WorkspaceFileEntry[];
  }>();
  const [filter, setFilter] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const used = useRef(false);
  const stale = revision !== request.revision;
  const entries =
    destination === snapshot?.folder ? snapshot.entries : undefined;
  const unreadable = destination === snapshot?.folder && !entries;
  const roots = selectDeletionRoots(request.items);
  const reason =
    failure ||
    (stale
      ? "The workspace changed. Review the items again."
      : unreadable
        ? "This folder is unavailable. Choose another folder."
        : moveConflict(roots, destination, entries));
  const locked = stale || busy || !!failure;
  useEffect(() => {
    if (stale) return;
    let live = true;
    setSnapshot(undefined);
    void list(destination.relative).then(
      (entries) => {
        if (live) setSnapshot({ folder: destination, entries });
      },
      () => {
        if (live) setSnapshot({ folder: destination });
      },
    );
    return () => {
      live = false;
    };
  }, [destination, list, stale]);

  function navigate(path: Folder[]) {
    setSnapshot(undefined);
    setFilter("");
    setFolders(path);
  }
  const dirs = entries?.filter(
    (entry) =>
      entry.isDir &&
      entry.name.toLowerCase().includes(filter.trim().toLowerCase()),
  );
  async function submit() {
    if (used.current || locked || reason || !entries) return;
    used.current = true;
    setBusy(true);
    try {
      await request.submit(destination.relative, destination.expected);
      close(true);
    } catch (error) {
      setFailure(
        error instanceof Error && error.message
          ? error.message
          : "Check the folder before trying again.",
      );
      setBusy(false);
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) close();
      }}
    >
      <DialogContent size="md" layout="scroll">
        <DialogHeader>
          <DialogTitle>
            {roots.length === 1
              ? roots[0]!.isDir
                ? "Move folder"
                : "Move file"
              : "Move " + roots.length + " items"}
          </DialogTitle>
          <DialogDescription>
            Select a destination in this workspace. Existing files won’t be
            replaced. Save unsaved changes before moving. Clean open files stay
            open.
            {roots.some((root) => root.isDir)
              ? " Selected folders include their contents."
              : ""}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="flex min-w-0 flex-col gap-3">
          <div
            className="grid max-h-28 min-w-0 gap-1 overflow-y-auto"
            translate="no"
          >
            {roots.map((item) => (
              <Text
                key={item.relative}
                size="control"
                className="whitespace-pre-wrap"
                wrap
              >
                {item.relative}
                {item.isDir ? "/" : ""}
              </Text>
            ))}
          </div>
          <div className="flex min-w-0 items-center gap-2">
            <IconButton
              label="Workspace root"
              disabled={locked || !folders.length}
              onClick={() => navigate([])}
            >
              <FolderRoot />
            </IconButton>
            <IconButton
              label="Up one folder"
              disabled={locked || !folders.length}
              onClick={() => navigate(folders.slice(0, -1))}
            >
              <ArrowUp />
            </IconButton>
            <Text
              role="status"
              aria-label="Destination"
              weight="medium"
              size="control"
              wrap
            >
              {destination.relative || "Workspace root"}
            </Text>
          </div>
          {entries && (
            <SearchField
              aria-label="Filter destination folders"
              placeholder="Filter folders"
              value={filter}
              disabled={locked}
              onChange={(event) => setFilter(event.target.value)}
            />
          )}
          <div className="max-h-52 min-h-0 overflow-y-auto" translate="no">
            {dirs?.slice(0, 120).map((folder) => {
              const next = {
                relative:
                  (destination.relative ? destination.relative + "/" : "") +
                  folder.name,
                expected: folder.mutationRevision,
              };
              const blocked =
                folder.name.includes("/") || !folder.name
                  ? "Invalid folder name."
                  : cannotEnter(roots, next);
              return (
                <ListRow
                  key={next.relative}
                  label={folder.name}
                  leading={FolderClosed}
                  disabled={locked || !!blocked}
                  description={blocked}
                  onOpen={() => {
                    if (!blocked && !locked) navigate([...folders, next]);
                  }}
                />
              );
            })}
            {dirs && !dirs.length && (
              <Text tone="muted" size="meta">
                {filter ? "No matching folders" : "No subfolders"}
              </Text>
            )}
            {dirs && dirs.length > 120 && (
              <Text tone="muted" wrap size="meta">
                Showing the first 120 folders. Filter to narrow the list.
              </Text>
            )}
            {!stale && !entries && !unreadable && (
              <PaneLoading inline label="Reading destination" />
            )}
          </div>
          {reason && (
            <Text role="alert" tone="danger" size="control" wrap>
              {reason}
            </Text>
          )}
        </DialogBody>
        <DialogFooter>
          <Button variant="quiet" disabled={busy} onClick={() => close()}>
            {failure || stale ? "Close" : "Cancel"}
          </Button>
          <Button
            variant="primary"
            disabled={locked || !!reason || !entries}
            onClick={() => void submit()}
          >
            Move here
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
