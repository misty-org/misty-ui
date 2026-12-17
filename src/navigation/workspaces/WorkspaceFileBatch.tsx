// Orca 298e0587 useFileDeletion and file-explorer-batch-deletion. One
// reviewed prompt per selection. Never silently turn a failure into a retry.
import { useRef, useState } from "react";
import {
  Copy,
  CopyPlus,
  Files,
  FileSymlink,
  FolderInput,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "../../controls/Button";
import { notify } from "../../feedback/Notices";
import { Text } from "../../display/Text";
import { ConfirmDeleteDialog } from "../../overlays/ConfirmDeleteDialog";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../overlays/Dialog";
import { MenuItem, MenuSeparator } from "../../overlays/MenuItem";
import {
  selectDeletionRoots,
  type WorkspaceFileBatch,
  type WorkspaceFileChoice,
} from "./file_explorer_selection";

import { moveLimit } from "./file_explorer_move";

export function batchLimit(
  action: WorkspaceFileBatch,
  items: readonly WorkspaceFileChoice[],
) {
  if (!items.length) return "Select files or folders first.";
  if (action === "copyRelative" || action === "copyAbsolute") return;
  if (action === "open" && items.some((item) => item.isDir))
    return "Select files only.";
  if (action === "open")
    return items.length > 20 ? "Select up to 20 files." : undefined;
  if (items.length > 50) return "Select up to 50 items.";
  if (items.some((row) => !row.expected?.trim()))
    return "Refresh files to verify all selected items.";
}

export function BatchItems({
  items,
  run,
  move,
  clear,
}: {
  items: readonly WorkspaceFileChoice[];
  run(action: WorkspaceFileBatch): void;
  clear(): void;
  move?(): void;
}) {
  const moveIssue = moveLimit(items);
  const option = (action: WorkspaceFileBatch) => {
    const reason = batchLimit(action, items);
    return { disabled: !!reason, reason, onSelect: () => run(action) };
  };
  return (
    <>
      <MenuItem label="Open selected files" icon={Files} {...option("open")} />
      <MenuItem
        label="Copy relative paths"
        icon={Copy}
        {...option("copyRelative")}
      />
      <MenuItem
        label="Copy full paths"
        icon={FileSymlink}
        {...option("copyAbsolute")}
      />
      <MenuItem
        label={
          items.some((item) => item.isDir)
            ? "Duplicate selected items"
            : "Duplicate selected files"
        }
        icon={CopyPlus}
        {...option("duplicate")}
      />
      {move && (
        <MenuItem
          label="Move selected items"
          icon={FolderInput}
          disabled={!!moveIssue}
          reason={moveIssue}
          onSelect={move}
        />
      )}
      <MenuItem
        label="Move selection to Trash"
        icon={Trash2}
        danger
        {...option("trash")}
      />
      <MenuSeparator />
      <MenuItem label="Clear selection" icon={X} onSelect={clear} />
    </>
  );
}
export interface BatchReview {
  action: "duplicate" | "trash";
  items: readonly WorkspaceFileChoice[];
  submit(): Promise<void>;
}
export function WorkspaceFileBatchDialog({
  request,
  close,
}: {
  request: BatchReview;
  close(): void;
}) {
  const [pending, setPending] = useState(false);
  const [error, warn] = useState("");
  const used = useRef(false);
  const submit = async () => {
    if (used.current) return;
    used.current = true;
    setPending(true);
    try {
      await request.submit();
      notify({
        message:
          roots.length === 1
            ? "Duplicated " + roots[0]!.relative + "."
            : "Duplicated " + roots.length + " items.",
      });
      close();
    } catch (cause) {
      warn(
        cause instanceof Error
          ? cause.message
          : "Check the folder before trying again.",
      );
    } finally {
      setPending(false);
    }
  };
  const trash = request.action === "trash";
  const roots = selectDeletionRoots(request.items);
  const folders = roots.some((row) => row.isDir);
  const singleFolder = request.items.length === 1 && folders;
  const rows = (
    <div className="grid max-h-52 min-w-0 gap-1 overflow-y-auto" translate="no">
      {roots.map((row) => (
        <Text
          key={row.relative}
          size="control"
          className="whitespace-pre-wrap"
          wrap
        >
          {row.relative}
          {row.isDir ? "/" : ""}
        </Text>
      ))}
    </div>
  );
  if (trash)
    return (
      <ConfirmDeleteDialog
        open
        title={
          "Move " +
          request.items.length +
          " selected " +
          (request.items.length === 1 ? "item" : "items") +
          " to Trash?"
        }
        what={
          (folders
            ? "These items and all folder contents will move to this computer’s Trash. Misty can’t undo folder removal."
            : "These files will move to this computer’s Trash.") +
          (roots.some((row) => !row.isDir)
            ? " For 30 minutes in this session, Undo can restore up to 50 eligible unchanged text files (1 MiB each), one at a time, newest first. Sensitive files are excluded."
            : "")
        }
        confirmLabel="Move to Trash"
        confirmDisabled={pending || !!error}
        onConfirm={async () => {
          if (used.current) throw Error("Review the selection again.");
          used.current = true;
          try {
            await request.submit();
          } catch (cause) {
            warn("failed");
            throw cause;
          }
        }}
        onOpenChange={(open) => {
          if (!open) close();
        }}
      >
        {rows}
      </ConfirmDeleteDialog>
    );
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) close();
      }}
    >
      <DialogContent size="md" layout="scroll">
        <DialogHeader>
          <DialogTitle>
            {singleFolder
              ? "Duplicate folder?"
              : folders
                ? "Duplicate selected items?"
                : "Duplicate selected files?"}
          </DialogTitle>
        </DialogHeader>
        <DialogBody className="grid min-w-0 gap-3">
          <Text size="control" wrap>
            {folders
              ? "Each folder copy includes its saved contents. Selected children are copied once with their folders. "
              : "Each copy uses the saved file on disk. "}
            Copies get new names in the same folder. Unsaved editor changes stay
            where they are.
          </Text>
          {rows}
          {error && (
            <Text role="alert" size="control" tone="danger" wrap>
              {error}
            </Text>
          )}
        </DialogBody>
        <DialogFooter>
          <Button variant="quiet" disabled={pending} onClick={close}>
            {error ? "Close" : "Cancel"}
          </Button>
          <Button
            variant="primary"
            disabled={pending || !!error}
            onClick={() => void submit()}
          >
            {singleFolder
              ? "Duplicate folder"
              : folders
                ? "Duplicate items"
                : "Duplicate files"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
