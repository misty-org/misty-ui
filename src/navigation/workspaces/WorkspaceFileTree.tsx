// Adapted from Orca right-sidebar/file-explorer/panel/FileExplorerToolbar,
// FileExplorerRow and tree/FileExplorerFilesTreePane. MIT, Copyright (c) 2026 Lovecast Inc.
import {
  WorkspaceFileSearchPane,
  type WorkspaceFileSearch,
} from "./WorkspaceFileSearch";
import {
  folderRelativePathToIncludeGlob,
  type WorkspaceSearchSeed,
} from "./workspace_search_seed";
import { WorkspaceMarkdownDialog } from "./WorkspaceMarkdownDialog";
import { DropdownMenu, DropdownMenuContent } from "../../overlays/DropdownMenu";
import { explorerKeys, replay } from "./workspace_file_tree_keys";
import {
  MenuCheckItem,
  MenuItem,
  MenuSeparator,
} from "../../overlays/MenuItem";
import { MenuTrigger } from "../../overlays/MenuTrigger";
import {
  useMemo,
  useImperativeHandle,
  useLayoutEffect,
  type Ref,
  useEffect,
  useState,
  useRef,
  type ReactNode,
} from "react";
import {
  Ellipsis,
  Search,
  FolderSearch,
  ListCollapse,
  RefreshCw,
  Redo2,
  Undo2,
} from "lucide-react";
import { Text } from "../../display/Text";
import { IconButton } from "../../controls/IconButton";
import { ActionBar } from "../../layout/ActionBar";

import {
  type PrepareWorkspaceFileAction,
  WorkspaceCreateMenu,
  useWorkspaceFileActions,
} from "./WorkspaceFileActions";
import { Branch } from "./WorkspaceFileBranch";
import { useExplorerSelection } from "./WorkspaceFileSelection";
import type { PrepareWorkspaceFileBatch } from "./file_explorer_selection";
import type { PrepareWorkspaceFileMove } from "./file_explorer_move";
export type { PrepareWorkspaceFileMove } from "./file_explorer_move";
export type {
  WorkspaceFileChoice,
  PrepareWorkspaceFileBatch,
  WorkspaceFileBatch,
} from "./file_explorer_selection";
export type { WorkspaceFileAction } from "./WorkspaceFileActions";

export interface WorkspaceFileEntry {
  mutationRevision?: string;
  name: string;
  isDir: boolean;
  ignored?: boolean;
}
export interface WorkspaceFileTreeCommands {
  focus(): void;
  search(): void;
  toggleDotfiles(): void;
  newMarkdown?(): void;
  openMarkdown?(): void;
  copy?(absolute: boolean): void;
}
export interface WorkspaceFileTreeProps {
  /** Capture the focused checkout now and revalidate it at submit. */
  prepareAction?: PrepareWorkspaceFileAction;
  prepareBatch?: PrepareWorkspaceFileBatch;
  prepareMove?: PrepareWorkspaceFileMove;
  commandsRef?: Ref<WorkspaceFileTreeCommands>;
  sourceRevision?: number;
  title: string;
  selected?: string;
  list(relative: string): Promise<readonly WorkspaceFileEntry[]>;
  onOpen(relative: string): void;
  onQuickOpen(): void;
  shortcut?: string;
  fileIcon?(name: string): ReactNode;
  onRefresh?(): void;
  onUndoFile?(): Promise<boolean>;
  onRedoFile?(): Promise<boolean>;
  search?: WorkspaceFileSearch;
  searchRef?: Ref<(query: string) => void>;
  onCopyPath?(path: string, absolute?: boolean, line?: number): void;
  onReveal?(path: string): void;
}

function ancestors(path: string | undefined) {
  if (!path) return [];
  const segments = path.split("/");
  return segments
    .slice(0, -1)
    .map((_, index) => segments.slice(0, index + 1).join("/"));
}

export function WorkspaceFileTree({
  sourceRevision = 0,
  prepareAction,
  prepareBatch,
  prepareMove,
  onUndoFile,
  onRedoFile,
  title,
  onQuickOpen,
  shortcut,
  onRefresh,
  search,
  searchRef,
  commandsRef,
  ...tree
}: WorkspaceFileTreeProps) {
  const [markdownOpen, setMarkdownOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [seed, setSeed] = useState<WorkspaceSearchSeed>();
  const showSearch = (seed: WorkspaceSearchSeed) => {
    setSeed(seed);
    setSearchOpen(true);
  };
  useImperativeHandle(searchRef, () => (query) => showSearch({ query }));
  const [showDotfiles, setShowDotfiles] = useState(true);
  const [showIgnored, setShowIgnored] = useState(true);
  const searchToggle = useRef<HTMLButtonElement>(null);
  const [opened, setOpened] = useState<Set<string>>(
    () => new Set(ancestors(tree.selected)),
  );
  const { start, dialog } = useWorkspaceFileActions(prepareAction, (parent) => {
    if (parent) setOpened((previous) => new Set([...previous, parent]));
    setSearchOpen(false);
  });
  const [revision, setRevision] = useState(0);
  const container = useRef<HTMLDivElement>(null);
  const selection = useExplorerSelection(
    container,
    prepareBatch,
    tree.selected,
    JSON.stringify([
      sourceRevision,
      revision,
      showDotfiles,
      showIgnored,
      searchOpen,
    ]),
    {
      prepareMove,
      list: tree.list,
      expand(path) {
        setOpened((previous) =>
          previous.has(path) ? previous : new Set([...previous, path]),
        );
      },
    },
  );
  // Orca file-explorer-dotfiles-shortcut.ts. Keep arrow-key navigation
  // in Explorer if hiding dotfiles unmounted its focused row.
  const beforeToggle = useRef<Element | null>(null);
  useLayoutEffect(() => {
    const previous = beforeToggle.current;
    beforeToggle.current = null;
    if (
      previous &&
      !previous.isConnected &&
      (!document.activeElement || document.activeElement === document.body)
    ) {
      const row = container.current?.querySelector<HTMLButtonElement>(
        "[data-file-tree-row] button",
      );
      (row ?? searchToggle.current)?.focus({ preventScroll: true });
    }
  }, [showDotfiles]);
  useImperativeHandle(commandsRef, () => ({
    focus() {
      setSearchOpen(false);
      const row = container.current?.querySelector<HTMLButtonElement>(
        "[data-file-tree-row] button",
      );
      if (searchOpen || !row) searchToggle.current?.focus();
      else row.focus();
    },
    search() {
      if (!search) return;
      if (!searchOpen) setSearchOpen(true);
      else
        container.current?.parentElement
          ?.querySelector<HTMLInputElement>(
            "[data-combined-search-field] input",
          )
          ?.focus();
    },
    newMarkdown: start
      ? () => start({ action: "createFile", parent: "" }, true)
      : undefined,
    openMarkdown: search?.markdown ? () => setMarkdownOpen(true) : undefined,
    toggleDotfiles() {
      if (container.current?.contains(document.activeElement))
        beforeToggle.current = document.activeElement;
      setShowDotfiles((current) => !current);
      setSearchOpen(false);
    },
    get copy() {
      const focus = document.activeElement;
      const focused =
        focus && container.current?.contains(focus)
          ? focus.closest<HTMLElement>("[data-file-tree-row]")?.dataset
              .fileTreeRow
          : undefined;
      if (focused && selection.copy) return selection.copy;
      const path = focused || tree.selected;
      return path && tree.onCopyPath
        ? (absolute: boolean) => tree.onCopyPath?.(path, absolute)
        : undefined;
    },
  }));
  const expand = useMemo(() => ancestors(tree.selected), [tree.selected]);
  useEffect(() => {
    if (expand.length)
      setOpened((previous) => new Set([...previous, ...expand]));
  }, [expand]);
  function toggle(path: string) {
    setOpened((previous) => {
      const next = new Set(previous);
      if (!next.delete(path)) next.add(path);
      return next;
    });
  }
  const refresh = () => {
    setRevision((r) => r + 1);
    onRefresh?.();
  };
  return (
    <section
      aria-label="Workspace files"
      className="flex h-full min-h-0 min-w-0 flex-col"
    >
      <div
        data-explorer-toolbar=""
        className="flex min-h-7 min-w-0 shrink-0 items-center gap-1.5 px-2 py-1"
      >
        <Text className="min-w-0 flex-1" full size="meta" weight="medium">
          {title}
        </Text>
        {start && (
          <WorkspaceCreateMenu
            start={start}
            onOpenMarkdown={
              search?.markdown ? () => setMarkdownOpen(true) : undefined
            }
          />
        )}
        {search && (
          <IconButton
            ref={searchToggle}
            size="sm"
            label="Search files"
            aria-expanded={searchOpen}
            data-explorer-search-toggle=""
            onClick={() => setSearchOpen((open) => !open)}
          >
            <Search />
          </IconButton>
        )}
        <ActionBar
          width="content"
          label="File explorer actions"
          items={[
            {
              id: "collapse",
              label: "Collapse folders",
              icon: ListCollapse,
              priority: 1,
              onSelect: () => {
                selection.clear();
                setOpened(new Set());
              },
              render: () => (
                <IconButton
                  size="sm"
                  label="Collapse folders"
                  onClick={() => {
                    selection.clear();
                    setOpened(new Set());
                  }}
                >
                  <ListCollapse />
                </IconButton>
              ),
            },
            {
              id: "refresh",
              label: "Refresh files",
              icon: RefreshCw,
              priority: 2,
              onSelect: refresh,
              render: () => (
                <IconButton size="sm" label="Refresh files" onClick={refresh}>
                  <RefreshCw />
                </IconButton>
              ),
            },
          ]}
          end={
            <IconButton
              size="sm"
              label="Quick Open files"
              shortcut={shortcut}
              onClick={onQuickOpen}
            >
              <FolderSearch />
            </IconButton>
          }
        />
        <DropdownMenu>
          <MenuTrigger
            label="File display options"
            iconOnly
            size="sm"
            icon={Ellipsis}
          />
          <DropdownMenuContent align="end">
            {!searchOpen && selection.actions}
            {(onUndoFile || onRedoFile) && (
              <>
                <MenuItem
                  icon={Undo2}
                  label="Undo file operation"
                  disabled={!onUndoFile}
                  onSelect={() => onUndoFile && replay(onUndoFile)}
                />
                <MenuItem
                  icon={Redo2}
                  label="Redo file operation"
                  disabled={!onRedoFile}
                  onSelect={() => onRedoFile && replay(onRedoFile)}
                />
                <MenuSeparator />
              </>
            )}
            <MenuCheckItem
              label="Show dotfiles"
              checked={showDotfiles}
              onCheckedChange={setShowDotfiles}
            />
            <MenuCheckItem
              label="Show Git ignored files"
              checked={showIgnored}
              onCheckedChange={setShowIgnored}
            />
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {!searchOpen && selection.bar}
      {search && searchOpen && (
        <WorkspaceFileSearchPane
          key={sourceRevision + ":" + revision}
          source={search}
          seed={seed}
          commands={{ onCopyPath: tree.onCopyPath, onReveal: tree.onReveal }}
          consume={() => setSeed(undefined)}
          fileIcon={tree.fileIcon}
          onClose={() => {
            setSearchOpen(false);
            searchToggle.current?.focus();
          }}
        />
      )}
      <div
        hidden={!!search && searchOpen}
        className="min-h-0 flex-1 overflow-auto px-1.5 pb-2"
        ref={container}
        onKeyDown={(event) =>
          explorerKeys(event, container, selection, onUndoFile, onRedoFile)
        }
        onPointerDown={selection.down}
      >
        <Branch
          key={sourceRevision + ":" + revision}
          {...tree}
          start={start}
          selection={selection}
          onFindInFolder={
            search
              ? (path) =>
                  showSearch({ include: folderRelativePathToIncludeGlob(path) })
              : undefined
          }
          showDotfiles={showDotfiles}
          showIgnored={showIgnored}
          relative=""
          expanded={opened}
          toggle={toggle}
        />
      </div>
      {dialog}
      {selection.dialog}
      {markdownOpen && search?.markdown && (
        <WorkspaceMarkdownDialog
          key={sourceRevision}
          source={search}
          close={() => setMarkdownOpen(false)}
        />
      )}
    </section>
  );
}
