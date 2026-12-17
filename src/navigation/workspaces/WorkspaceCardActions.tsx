// Derived from Orca's sidebar/workspace-actions/context-menu/WorktreeContextMenuPopup
// and WorktreeContextMenuSubMenus. MIT, Copyright (c) 2026 Lovecast Inc.
import {
  Bot,
  Copy,
  FileDiff,
  FolderOpen,
  FolderSearch,
  GitBranch,
  SquareTerminal,
} from "lucide-react";
import { MenuItem, MenuSeparator, MenuSubmenu } from "../../overlays/MenuItem";

export type WorkspaceCardAction =
  | "agent"
  | "terminal"
  | "files"
  | "review"
  | "reveal"
  | "copy-path"
  | "copy-branch";

export function WorkspaceCardActions({
  linked,
  branch,
  onAction,
}: {
  linked: boolean;
  branch?: string;
  onAction(action: WorkspaceCardAction): void;
}) {
  return (
    <>
      <MenuSeparator />
      <MenuItem
        icon={SquareTerminal}
        label={linked ? "New workspace terminal" : "New private terminal"}
        onSelect={() => onAction("terminal")}
      />
      {linked && (
        <>
          <MenuItem
            icon={Bot}
            label="Start local agent"
            onSelect={() => onAction("agent")}
          />
          <MenuItem
            icon={FolderSearch}
            label="Browse files"
            onSelect={() => onAction("files")}
          />
          <MenuItem
            icon={FileDiff}
            label="Review changes"
            onSelect={() => onAction("review")}
          />
          <MenuItem
            icon={FolderOpen}
            label="Reveal in file manager"
            onSelect={() => onAction("reveal")}
          />
          <MenuSubmenu label="Copy" icon={Copy}>
            <MenuItem
              icon={Copy}
              label="Copy workspace path"
              onSelect={() => onAction("copy-path")}
            />
            {branch && (
              <MenuItem
                icon={GitBranch}
                label="Copy branch name"
                onSelect={() => onAction("copy-branch")}
              />
            )}
          </MenuSubmenu>
        </>
      )}
    </>
  );
}
