// Adapted from Orca's file-explorer-row-context-menu.tsx, FileExplorerBackgroundMenu.tsx
// and useFileExplorerInlineInput.ts. MIT, Copyright (c) 2026 Lovecast Inc.
import { useState } from "react";
import {
  Copy,
  CopyPlus,
  FilePlus2,
  FolderPlus,
  FolderInput,
  FolderSearch,
  FolderSearch2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { WorkspaceFileBatchDialog } from "./WorkspaceFileBatch";
import { notify } from "../../feedback/Notices";
import { ConfirmDeleteDialog } from "../../overlays/ConfirmDeleteDialog";
import { DropdownMenu, DropdownMenuContent } from "../../overlays/DropdownMenu";
import { MenuItem, MenuSeparator } from "../../overlays/MenuItem";
import { MenuTrigger } from "../../overlays/MenuTrigger";
import { RenameItemDialog } from "../../patterns/RenameItemDialog";
import type {
  WorkspaceFileEntry,
  WorkspaceFileTreeProps,
} from "./WorkspaceFileTree";

export type WorkspaceFileAction =
  | { action: "createFile" | "createFolder"; parent: string }
  | {
      action: "rename" | "trash" | "duplicate";
      relative: string;
      expected: string;
      isDir: boolean;
    };

export type PrepareWorkspaceFileAction = (
  target: WorkspaceFileAction,
) => (name: string) => Promise<boolean>;
type Start = (target: WorkspaceFileAction, markdown?: boolean) => void;

function CreateItems({ parent, start }: { parent: string; start: Start }) {
  return (
    <>
      <MenuItem
        label="New file"
        icon={FilePlus2}
        onSelect={() => start({ action: "createFile", parent })}
      />
      <MenuItem
        label="New Markdown"
        icon={FilePlus2}
        onSelect={() => start({ action: "createFile", parent }, true)}
      />
      <MenuItem
        label="New folder"
        icon={FolderPlus}
        onSelect={() => start({ action: "createFolder", parent })}
      />
    </>
  );
}

export function WorkspaceCreateMenu({
  start,
  onOpenMarkdown,
}: {
  start: Start;
  onOpenMarkdown?: () => void;
}) {
  return (
    <DropdownMenu>
      <MenuTrigger label="New file or folder" iconOnly size="sm" icon={Plus} />
      <DropdownMenuContent align="end">
        <CreateItems parent="" start={start} />
        {onOpenMarkdown && (
          <MenuItem
            label="Open Markdown"
            icon={FolderSearch}
            onSelect={onOpenMarkdown}
          />
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function parentOf(relative: string) {
  return relative.split("/").slice(0, -1).join("/");
}

export function WorkspaceFileMenu({
  item,
  path,
  start,
  move,
  onFindInFolder,
  onCopyPath,
  onReveal,
}: Pick<WorkspaceFileTreeProps, "onReveal" | "onCopyPath"> & {
  item: WorkspaceFileEntry;
  path: string;
  start?: Start;
  move?(): void;
  onFindInFolder?(path: string): void;
}) {
  // On a file row Orca creates a sibling. A folder row creates a child.
  const parent = item.isDir ? path : parentOf(path);
  const expected = item.mutationRevision;
  const unavailable = typeof expected !== "string" || !expected.trim();
  const reason = unavailable
    ? "Refresh files to verify this item before changing it."
    : undefined;
  const change = (action: "rename" | "trash" | "duplicate") => {
    if (expected && !unavailable)
      start?.({ action, relative: path, expected, isDir: item.isDir });
  };
  return (
    <>
      {start && <CreateItems parent={parent} start={start} />}
      {item.isDir && onFindInFolder && (
        <MenuItem
          label="Find in folder"
          icon={FolderSearch}
          onSelect={() => onFindInFolder(path)}
        />
      )}
      {onCopyPath && (
        <MenuItem
          label="Copy relative path"
          icon={Copy}
          onSelect={() => onCopyPath(path)}
        />
      )}
      {onReveal && (
        <MenuItem
          label="Reveal in file manager"
          icon={FolderSearch2}
          onSelect={() => onReveal(path)}
        />
      )}
      {move && (
        <MenuItem
          icon={FolderInput}
          label="Move to folder"
          disabled={unavailable}
          reason={reason}
          onSelect={move}
        />
      )}
      {start && (
        <>
          <MenuSeparator />
          <MenuItem
            label="Rename"
            icon={Pencil}
            disabled={unavailable}
            reason={reason}
            onSelect={() => change("rename")}
          />
          <MenuItem
            label={item.isDir ? "Duplicate folder" : "Duplicate"}
            icon={CopyPlus}
            disabled={unavailable}
            reason={reason}
            onSelect={() => change("duplicate")}
          />
          <MenuItem
            danger
            label="Move to Trash"
            icon={Trash2}
            disabled={unavailable}
            reason={reason}
            onSelect={() => change("trash")}
          />
        </>
      )}
    </>
  );
}

export function useWorkspaceFileActions(
  prepare: PrepareWorkspaceFileAction | undefined,
  onCreated: (parent: string) => void,
) {
  const [request, setRequest] = useState<{
    target: WorkspaceFileAction;
    markdown: boolean;
    submit: ReturnType<PrepareWorkspaceFileAction>;
  }>();
  const start: Start | undefined = prepare
    ? (target, markdown = false) => {
        const submit = prepare(target);
        if (target.action === "duplicate" && !target.isDir) {
          void submit("").catch((error: unknown) =>
            notify({
              tone: "error",
              message:
                error instanceof Error
                  ? error.message
                  : "Couldn’t duplicate this file.",
            }),
          );
          return;
        }
        setRequest({
          target,
          submit,
          markdown: markdown && target.action === "createFile",
        });
      }
    : undefined;
  const close = () => setRequest(undefined);
  const target = request?.target;
  if (!target || !request || !prepare) return { start };
  if (target.action === "duplicate")
    return {
      start,
      dialog: (
        <WorkspaceFileBatchDialog
          request={{
            action: "duplicate",
            items: [target],
            submit: async () => {
              await request.submit("");
            },
          }}
          close={close}
        />
      ),
    };
  if (target.action === "trash")
    return {
      start,
      dialog: (
        <ConfirmDeleteDialog
          open
          title="Move to Trash?"
          what={
            target.isDir
              ? `The folder “${target.relative}” and all its contents will move to the Trash on this computer. Misty can’t undo folder removal.`
              : `The file “${target.relative}” will move to the Trash on this computer. In this session, Undo can restore eligible unchanged text files up to 1 MiB for 30 minutes. Sensitive files are excluded.`
          }
          confirmLabel="Move to Trash"
          onConfirm={async () => {
            await request.submit("");
          }}
          onOpenChange={(open) => {
            if (!open) close();
          }}
        />
      ),
    };
  const rename = target.action === "rename";
  const parent = "parent" in target ? target.parent : parentOf(target.relative);
  const folder =
    target.action === "createFolder" || ("isDir" in target && target.isDir);
  const kind = folder ? "folder" : "file";
  return {
    start,
    dialog: (
      <RenameItemDialog
        title={
          request.markdown
            ? "New Markdown"
            : (rename ? "Rename " : "New ") + kind
        }
        initialName={
          rename
            ? target.relative.split("/").at(-1)!
            : request.markdown
              ? "Untitled.md"
              : ""
        }
        fieldLabel={parent ? "Name in " + parent : "Name"}
        confirmLabel={rename ? "Rename" : "Create"}
        onConfirm={async (name) => {
          const file =
            request.markdown && !/\.(md|markdown|mdx)$/i.test(name)
              ? name + ".md"
              : name;
          if (await request.submit(file)) onCreated(parent);
        }}
        onClose={close}
      />
    ),
  };
}
