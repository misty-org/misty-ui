import { useMemo, useRef, useState, useEffect } from "react";
import {
  ChevronRight,
  File,
  Folder,
  FolderOpen,
  RefreshCw,
} from "lucide-react";
import { detectShortcutPlatform } from "../../lib/shortcuts";
import { TreeRow } from "../../display/TreeRow";
import { PaneLoading } from "../../feedback/PaneLoading";
import { Text } from "../../display/Text";
import { Button } from "../../controls/Button";
import {
  WorkspaceFileMenu,
  type useWorkspaceFileActions,
} from "./WorkspaceFileActions";
import type {
  WorkspaceFileTreeProps,
  WorkspaceFileEntry,
} from "./WorkspaceFileTree";
import type { ExplorerSelection } from "./WorkspaceFileSelection";
interface BranchProps extends Pick<
  WorkspaceFileTreeProps,
  | "list"
  | "liveRevision"
  | "selected"
  | "fileIcon"
  | "onOpen"
  | "onCopyPath"
  | "onReveal"
> {
  selection: ExplorerSelection;
  start?: ReturnType<typeof useWorkspaceFileActions>["start"];
  onFindInFolder?(path: string): void;
  showDotfiles: boolean;
  showIgnored: boolean;
  relative: string;
  expanded: ReadonlySet<string>;
  toggle(relative: string): void;
}
export function Branch(props: BranchProps) {
  const { relative, list, liveRevision } = props;
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [all, setItems] = useState<readonly WorkspaceFileEntry[] | null>();
  const items = useMemo(
    () =>
      all === null
        ? null
        : all?.filter(
            (item) =>
              (props.showDotfiles || !item.name.startsWith(".")) &&
              (props.showIgnored || !item.ignored),
          ),
    [all, props.showDotfiles, props.showIgnored],
  );
  useEffect(() => {
    let live = true;
    setItems(undefined);
    void list(relative).then(
      (next) => {
        if (live) setItems(next);
      },
      () => {
        if (live) setItems(null);
      },
    );
    return () => {
      live = false;
    };
  }, [list, relative, reload]);
  const listed = useRef(liveRevision);
  useEffect(() => {
    if (listed.current === liveRevision) return;
    listed.current = liveRevision;
    let live = true;
    void list(relative).then(
      (next) => {
        if (live) setItems(next);
      },
      // The folder itself may be gone, which the folder above shows.
      () => {},
    );
    return () => {
      live = false;
    };
  }, [list, relative, liveRevision]);
  const depth = relative ? relative.split("/").length : 0;
  if (items === undefined)
    return <PaneLoading inline label="Read workspace files" />;
  if (!items)
    return (
      <Button
        variant="quiet"
        icon={RefreshCw}
        onClick={() => setReload((value) => value + 1)}
      >
        Retry {relative || "folder"}
      </Button>
    );
  if (!items.length)
    return (
      <Text tone="muted" size="meta" className="px-3 py-1">
        Empty folder
      </Text>
    );
  const shown = items.slice(0, page * 160);
  const active = props.selected
    ?.slice(relative ? relative.length + 1 : 0)
    .split("/")[0];
  const reveal = active && items.find((item) => item.name === active);
  if (reveal && !shown.includes(reveal)) shown.push(reveal);
  return (
    <>
      {shown.map((item) => {
        const path = relative ? relative + "/" + item.name : item.name;
        const open = props.expanded.has(path);
        const expanded = item.isDir ? open : undefined;
        const choice = {
          relative: path,
          isDir: item.isDir,
          expected: item.mutationRevision,
        };
        return (
          <div
            key={path}
            data-file-tree-row={path}
            ref={(row) => props.selection.register(row, choice)}
          >
            <div
              data-reorder-handle={props.selection.down ? "" : undefined}
              className="select-none"
            >
              <TreeRow
                label={item.name}
                full={path}
                depth={depth}
                onOpenKeyDown={(event) => {
                  if (props.selection.keys(event, choice)) return;
                  const wantsDelete =
                    (event.key === "Delete" && !event.metaKey) ||
                    (event.key === "Backspace" &&
                      event.metaKey &&
                      detectShortcutPlatform() === "macos");
                  const expected = item.mutationRevision;
                  if (
                    !wantsDelete ||
                    !expected?.trim() ||
                    !props.start ||
                    event.currentTarget !== document.activeElement ||
                    event.repeat ||
                    event.defaultPrevented ||
                    event.nativeEvent.isComposing ||
                    event.altKey ||
                    event.ctrlKey ||
                    event.shiftKey
                  )
                    return;
                  event.preventDefault();
                  event.stopPropagation();
                  // Use the exact row's host receipt and the same review dialog as its menu.
                  props.start({
                    action: "trash",
                    relative: path,
                    expected,
                    isDir: item.isDir,
                  });
                }}
                openLabel={
                  (item.isDir ? (open ? "Collapse " : "Expand ") : "Open ") +
                  path
                }
                icon={
                  item.isDir ? (
                    open ? (
                      <FolderOpen />
                    ) : (
                      <Folder />
                    )
                  ) : (
                    (props.fileIcon?.(item.name) ?? <File />)
                  )
                }
                menu={
                  props.selection.selected?.has(path) &&
                  props.selection.menu ? (
                    props.selection.menu
                  ) : props.start ||
                    props.selection.move ||
                    props.onCopyPath ||
                    props.onReveal ||
                    (item.isDir && props.onFindInFolder) ? (
                    <WorkspaceFileMenu
                      item={item}
                      path={path}
                      start={props.start}
                      move={
                        props.selection.move
                          ? () => props.selection.move?.(choice)
                          : undefined
                      }
                      onFindInFolder={props.onFindInFolder}
                      onCopyPath={props.onCopyPath}
                      onReveal={props.onReveal}
                    />
                  ) : undefined
                }
                dimmed={item.ignored}
                selected={
                  props.selection.selected?.has(path) ?? props.selected === path
                }
                pressed={props.selection.selected?.has(path)}
                chevron={item.isDir}
                expanded={expanded}
                onOpen={(event) =>
                  props.selection.click(path, event, () =>
                    item.isDir ? props.toggle(path) : props.onOpen(path),
                  )
                }
              />
            </div>
            {expanded && <Branch {...props} relative={path} />}
          </div>
        );
      })}
      {items.length > shown.length && (
        <Button
          variant="quiet"
          icon={ChevronRight}
          onClick={() => setPage((value) => value + 1)}
        >
          Show more files
        </Button>
      )}
    </>
  );
}
