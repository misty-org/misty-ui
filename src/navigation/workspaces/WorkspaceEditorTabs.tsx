// Adapted from Orca tab-bar/editor-tabs/EditorFileTabContextMenu and
// EditorFileTabCloseButton. MIT, Copyright (c) 2026 Lovecast Inc.
import {
  Copy,
  CopyX,
  Ellipsis,
  ExternalLink,
  Eye,
  FileCode,
  ListX,
  Pin,
  PinOff,
  RotateCcw,
  SaveAll,
  Table2,
  X,
} from "lucide-react";
import type { ReactNode } from "react";
import { TabStrip } from "../TabStrip";
import { MenuItem, MenuSeparator } from "../../overlays/MenuItem";
import { MenuTrigger } from "../../overlays/MenuTrigger";
import { DropdownMenu, DropdownMenuContent } from "../../overlays/DropdownMenu";

export interface WorkspaceEditorFile {
  relative: string;
  pinned: boolean;
  markdown?: boolean;
  html?: boolean;
  dataset?: boolean;
  preview?: boolean;
  dirty: boolean;
}

export interface WorkspaceEditorTabsProps {
  files: readonly WorkspaceEditorFile[];
  active: string;
  canReopen: boolean;
  canSave: boolean;
  fileIcon(name: string): ReactNode;
  onSelect(path: string): void;
  onReorder(path: string, index: number): void;
  onPreview(path: string, preview: boolean): void;
  onTogglePin(path: string): void;
  onClose(path: string): void;
  onCloseGroup(keep?: string): void;
  onReopen(): void;
  onSaveAll(): void;
  onCopy(path: string, absolute: boolean): void;
  onReveal(path: string): void;
}

function FileMenu({
  file,
  actions,
}: {
  file: WorkspaceEditorFile;
  actions: WorkspaceEditorTabsProps;
}) {
  const path = file.relative;
  const closable = actions.files.filter((tab) => !tab.dirty && !tab.pinned);
  return (
    <>
      <MenuItem
        icon={file.pinned ? PinOff : Pin}
        label={file.pinned ? "Unpin tab" : "Pin tab"}
        onSelect={() => actions.onTogglePin(path)}
      />
      <MenuItem
        icon={SaveAll}
        label="Save all files"
        disabled={!actions.canSave}
        onSelect={actions.onSaveAll}
      />
      <MenuSeparator />
      <MenuItem icon={X} label="Close" onSelect={() => actions.onClose(path)} />
      <MenuItem
        icon={CopyX}
        label="Close others"
        disabled={!closable.some((tab) => tab.relative !== path)}
        onSelect={() => actions.onCloseGroup(path)}
      />
      <MenuItem
        icon={ListX}
        label="Close all editor tabs"
        disabled={!closable.length}
        onSelect={() => actions.onCloseGroup()}
      />
      <MenuItem
        icon={RotateCcw}
        label="Reopen closed file"
        disabled={!actions.canReopen}
        onSelect={actions.onReopen}
      />
      <MenuSeparator />
      {file.dataset && (
        <MenuItem
          icon={file.preview ? FileCode : Table2}
          label={file.preview ? "Edit source" : "Open table"}
          onSelect={() => actions.onPreview(path, !file.preview)}
        />
      )}
      {(file.markdown || file.html) && (
        <MenuItem
          icon={file.preview ? FileCode : Eye}
          label={
            file.html
              ? file.preview
                ? "Open source"
                : "Open HTML preview"
              : file.preview
                ? "Edit Markdown"
                : "Open Markdown preview"
          }
          onSelect={() => actions.onPreview(path, !file.preview)}
        />
      )}
      <MenuItem
        icon={Copy}
        label="Copy path"
        onSelect={() => actions.onCopy(path, true)}
      />
      <MenuItem
        icon={Copy}
        label="Copy relative path"
        onSelect={() => actions.onCopy(path, false)}
      />
      <MenuItem
        icon={ExternalLink}
        label="Reveal in file manager"
        onSelect={() => actions.onReveal(path)}
      />
    </>
  );
}

export function WorkspaceEditorTabs(props: WorkspaceEditorTabsProps) {
  const names = new Map<string, number>();
  const basename = (path: string) => path.split("/").pop() || path;
  for (const file of props.files) {
    const name = basename(file.relative);
    names.set(name, (names.get(name) ?? 0) + 1);
  }
  const active = props.files.find((tab) => tab.relative === props.active);
  return (
    <TabStrip
      compact
      label="Open workspace files"
      active={props.active}
      tabs={props.files.map((file) => {
        const name = basename(file.relative);
        const label = names.get(name) === 1 ? name : file.relative;
        const suffix =
          (file.preview ? (file.dataset ? " (table)" : " (preview)") : "") +
          (file.dirty ? " (unsaved)" : "");
        return {
          id: file.relative,
          label: label + suffix,
          full: file.relative + suffix + (file.pinned ? " (pinned)" : ""),
          icon: file.pinned ? <Pin aria-hidden /> : props.fileIcon(name),
          closeLabel: file.pinned ? undefined : "Close " + file.relative,
          menu: <FileMenu file={file} actions={props} />,
        };
      })}
      onSelect={props.onSelect}
      onReorder={props.onReorder}
      onClose={props.onClose}
      end={
        active && (
          <DropdownMenu>
            <MenuTrigger
              iconOnly
              label="More file actions"
              icon={Ellipsis}
              size="sm"
            />
            <DropdownMenuContent align="end">
              <FileMenu file={active} actions={props} />
            </DropdownMenuContent>
          </DropdownMenu>
        )
      }
    />
  );
}
