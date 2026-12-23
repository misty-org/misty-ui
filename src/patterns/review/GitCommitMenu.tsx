import type { ReactElement } from "react";
import {
  Copy,
  GitBranchPlus,
  Cherry,
  Globe,
  Hash,
  MoreHorizontal,
  Sparkles,
  Tag,
  Undo2,
} from "lucide-react";
import { notify } from "../../feedback/Notices";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "../../overlays/ContextMenu";
import { DropdownMenu, DropdownMenuContent } from "../../overlays/DropdownMenu";
import { MenuItem, MenuSeparator } from "../../overlays/MenuItem";
import { MenuTrigger } from "../../overlays/MenuTrigger";
import type { CommitGraphEntry } from "./GitCommitGraph";

export interface GitCommitActions {
  onOpenRemote?(commit: CommitGraphEntry): void;
  onExplain?(commit: CommitGraphEntry): void;
  /** Each action opens review for this exact row. Omit unavailable actions. */
  onCherryPick?(commit: CommitGraphEntry): void;
  onRevert?(commit: CommitGraphEntry): void;
  onCreateBranch?(commit: CommitGraphEntry): void;
  onCreateTag?(commit: CommitGraphEntry): void;
  /** Cherry-pick and revert compare a merge commit with its first parent. */
  allowMerges?: boolean;
}

async function copyCommit(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    notify({ message: "Copied to clipboard." });
  } catch {
    notify({ message: "Couldn’t copy to clipboard.", tone: "error" });
  }
}

/** Share one set of actions between a row's context menu and its keyboard-accessible details. */
export function GitCommitMenu({
  commit,
  children,
  onOpenRemote,
  onExplain,
  onCherryPick,
  onRevert,
  onCreateBranch,
  onCreateTag,
  allowMerges = false,
}: GitCommitActions & { commit: CommitGraphEntry; children?: ReactElement }) {
  const merge = !allowMerges && (commit.parentIds?.length ?? 0) > 1;
  const reason = merge
    ? "Choose a non-merge commit. Merge commits require a mainline parent."
    : undefined;
  const items = (
    <>
      {onCreateBranch && (
        <MenuItem
          icon={GitBranchPlus}
          label="Create branch here"
          onSelect={() => onCreateBranch(commit)}
        />
      )}
      {onCreateTag && (
        <MenuItem
          icon={Tag}
          label="Create tag here"
          onSelect={() => onCreateTag(commit)}
        />
      )}
      {onCherryPick && (
        <MenuItem
          icon={Cherry}
          label="Cherry-pick"
          disabled={merge}
          reason={reason}
          onSelect={() => onCherryPick(commit)}
        />
      )}
      {onRevert && (
        <MenuItem
          icon={Undo2}
          label="Revert"
          disabled={merge}
          reason={reason}
          onSelect={() => onRevert(commit)}
        />
      )}
      {(onCreateBranch || onCreateTag || onCherryPick || onRevert) && <MenuSeparator />}
      {onOpenRemote && (
        <MenuItem
          icon={Globe}
          label="Open commit in browser"
          onSelect={() => onOpenRemote(commit)}
        />
      )}
      <MenuItem
        icon={Hash}
        label="Copy commit hash"
        onSelect={() => void copyCommit(commit.sha)}
      />
      <MenuItem
        icon={Copy}
        label="Copy commit message"
        onSelect={() =>
          void copyCommit(
            [commit.subject, commit.body].filter(Boolean).join("\n\n"),
          )
        }
      />
      {onExplain && (
        <>
          <MenuSeparator />
          <MenuItem
            icon={Sparkles}
            label="Explain commit with agent"
            onSelect={() => onExplain(commit)}
          />
        </>
      )}
    </>
  );
  if (children)
    return (
      <ContextMenu>
        <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
        <ContextMenuContent>{items}</ContextMenuContent>
      </ContextMenu>
    );
  return (
    <DropdownMenu>
      <MenuTrigger
        iconOnly
        size="sm"
        label="Commit actions"
        icon={MoreHorizontal}
      />
      <DropdownMenuContent align="end">{items}</DropdownMenuContent>
    </DropdownMenu>
  );
}
