// Ported from Orca file-explorer/combined-search/{CombinedSearchRowView,
// use-name-match-row-actions}. MIT, Copyright (c) 2026 Lovecast Inc.
import { Copy, FolderSearch2, Link2, FileSymlink } from "lucide-react";
import type { ReactNode } from "react";
import { Pressable } from "../../controls/Pressable";
import { RowActions } from "../../overlays/RowActions";
import { MenuItem } from "../../overlays/MenuItem";
import { Text } from "../../display/Text";

export type WorkspaceResultActions = {
  onCopyPath?(path: string, absolute?: boolean, line?: number): void;
  onReveal?(path: string): void;
};
export interface SearchResultOption {
  label: string;
  section?: string;
  action(): void;
  content: ReactNode;
  target?: { path: string; line?: number };
}

// Bind actions to the result itself. An unrelated selection can still be
// active in the hidden tree or in another file editor.
export function WorkspaceSearchResult({
  option,
  id,
  selected,
  onActive,
  commands,
}: {
  option: SearchResultOption;
  id: string;
  selected: boolean;
  onActive(): void;
  commands?: WorkspaceResultActions;
}) {
  const target = option.target;
  return (
    <div role="presentation">
      {option.section && (
        <Text
          as="div"
          tone="muted"
          size="caption"
          weight="medium"
          className="px-2 py-1"
        >
          {option.section}
        </Text>
      )}
      <div className="group/row flex min-w-0 items-center">
        <Pressable
          role="option"
          id={id}
          aria-selected={selected}
          selected={selected}
          wash="control"
          tabIndex={-1}
          aria-label={option.label}
          onMouseMove={onActive}
          onMouseDown={(event) => {
            if (event.button === 0) event.preventDefault();
          }}
          className="flex min-w-0 flex-1 items-center gap-(--ui-row-gap) rounded-(--ui-control-radius) px-(--ui-control-inset) py-1 text-left"
          onClick={option.action}
        >
          {option.content}
        </Pressable>
        {target && (commands?.onCopyPath || commands?.onReveal) && (
          <RowActions
            label={
              "Actions for " +
              target.path +
              (target.line ? ":" + target.line : "")
            }
          >
            {() => (
              <>
                {commands.onCopyPath && (
                  <>
                    {target.line && (
                      <MenuItem
                        label="Copy path and line"
                        icon={Link2}
                        onSelect={() =>
                          commands.onCopyPath?.(target.path, false, target.line)
                        }
                      />
                    )}
                    <MenuItem
                      label="Copy relative path"
                      icon={Copy}
                      onSelect={() => commands.onCopyPath?.(target.path)}
                    />
                    <MenuItem
                      label="Copy absolute path"
                      icon={FileSymlink}
                      onSelect={() => commands.onCopyPath?.(target.path, true)}
                    />
                  </>
                )}
                {commands.onReveal && (
                  <MenuItem
                    label="Reveal in file manager"
                    icon={FolderSearch2}
                    onSelect={() => commands.onReveal?.(target.path)}
                  />
                )}
              </>
            )}
          </RowActions>
        )}
      </div>
    </div>
  );
}
