// Port of Orca 298e0587 useFileExplorerSelection, useFileExplorerKeys and
// file-explorer-keyboard-navigation. MIT, Copyright (c) 2026 Lovecast Inc.
import {
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type RefObject,
} from "react";
import { Ellipsis, ListChecks, X } from "lucide-react";
import { Text } from "../../display/Text";
import { IconButton } from "../../controls/IconButton";
import { DropdownMenu, DropdownMenuContent } from "../../overlays/DropdownMenu";
import { MenuItem } from "../../overlays/MenuItem";
import { MenuTrigger } from "../../overlays/MenuTrigger";
import { notify } from "../../feedback/Notices";
import { detectShortcutPlatform } from "../../lib/shortcuts";
import {
  createEmptyFileExplorerSelection,
  createSingleFileExplorerSelection,
  getFileExplorerSelectionMode,
  isFileExplorerSecondaryClick,
  updateFileExplorerSelection,
  type FileExplorerSelectionState,
  type FileExplorerSelectionMode,
  type WorkspaceFileChoice,
  type WorkspaceFileBatch,
  type PrepareWorkspaceFileBatch,
} from "./file_explorer_selection";
import {
  BatchItems,
  WorkspaceFileBatchDialog,
  batchLimit,
  type BatchReview,
} from "./WorkspaceFileBatch";

import { useWorkspaceFileMoves } from "./WorkspaceFileDrag";
import type { WorkspaceFileTreeProps } from "./WorkspaceFileTree";

type Picked = {
  state: FileExplorerSelectionState;
  items: WorkspaceFileChoice[];
  manual: boolean;
};
const maximum = 500;
export type ExplorerSelection = ReturnType<typeof useExplorerSelection>;

export function useExplorerSelection(
  container: RefObject<HTMLDivElement | null>,
  prepare: PrepareWorkspaceFileBatch | undefined,
  active: string | undefined,
  revision: string,
  moves: Pick<WorkspaceFileTreeProps, "prepareMove" | "list"> & {
    expand(path: string): void;
  },
) {
  const available = useRef(new WeakMap<HTMLElement, WorkspaceFileChoice>());
  const [picked, pick] = useState<Picked>();
  const [request, setRequest] = useState<BatchReview>();
  const anchor = useRef<string | null>(null);
  const isMac = detectShortcutPlatform() === "macos";
  const selected = picked?.state.selectedPaths;
  const count = picked?.items.length ?? 0;
  function clear() {
    anchor.current = null;
    pick(undefined);
  }
  useLayoutEffect(() => {
    clear();
  }, [revision]);

  function register(row: HTMLElement | null, item: WorkspaceFileChoice) {
    if (row) available.current.set(row, item);
  }
  const visible = () =>
    Array.from(
      container.current?.querySelectorAll<HTMLElement>(
        "[data-file-tree-row]",
      ) ?? [],
    ).flatMap((element) => {
      const item = available.current.get(element);
      return item ? [{ element, item }] : [];
    });
  function commit(
    state: FileExplorerSelectionState,
    rows: ReturnType<typeof visible>,
    manual: boolean,
  ) {
    if (state.selectedPaths.size > maximum) {
      notify({ tone: "error", message: "Select up to 500 visible items." });
      return;
    }
    const items = rows
      .map((row) => row.item)
      .filter((item) => state.selectedPaths.has(item.relative));
    anchor.current = state.anchorPath;
    pick(items.length || manual ? { state, items, manual } : undefined);
  }
  function all() {
    const rows = visible();
    const paths = rows.map((row) => row.item.relative);
    if (paths.length)
      commit(
        {
          activePath: paths.at(-1)!,
          anchorPath: paths[0]!,
          selectedPaths: new Set(paths),
        },
        rows,
        !!picked?.manual,
      );
  }
  function select(
    path: string,
    mode: FileExplorerSelectionMode,
    origin?: string,
  ) {
    const rows = visible();
    const paths = rows.map((row) => row.item.relative);
    if (!paths.includes(path)) return;
    const initial =
      picked?.state ??
      createSingleFileExplorerSelection(
        origin ??
          anchor.current ??
          (mode === "toggle" ? null : (active ?? null)),
      );
    commit(
      updateFileExplorerSelection(initial, paths, path, mode),
      rows,
      !!picked?.manual,
    );
  }
  function click(
    path: string,
    event: MouseEvent<HTMLButtonElement>,
    activate: () => void,
  ) {
    if (!prepare) {
      activate();
      return;
    }
    if (isFileExplorerSecondaryClick(event, isMac)) return;
    const mode = getFileExplorerSelectionMode(event, isMac);
    if (mode !== "replace" || picked?.manual) {
      event.preventDefault();
      select(path, mode === "replace" ? "toggle" : mode);
      return;
    }
    clear();
    anchor.current = path;
    activate();
  }
  function resolve(item?: WorkspaceFileChoice) {
    const items =
      item && !selected?.has(item.relative) ? [item] : picked?.items;
    if (!items?.length) return;
    const paths = new Set(items.map((row) => row.relative));
    const fresh = visible()
      .map((row) => row.item)
      .filter((row) => paths.has(row.relative));
    if (
      fresh.length !== items.length ||
      fresh.some(
        (item, i) =>
          item.relative !== items[i]!.relative ||
          item.expected !== items[i]!.expected ||
          item.isDir !== items[i]!.isDir,
      )
    ) {
      clear();
      notify({
        message: "The file tree changed. Select the items again.",
        tone: "error",
      });
      return;
    }
    return items;
  }
  const move = useWorkspaceFileMoves({
    container,
    revision,
    prepare: request ? undefined : moves.prepareMove,
    list: moves.list,
    read: (row) => available.current.get(row),
    resolve,
    expand: moves.expand,
    clear,
  });
  function run(action: WorkspaceFileBatch, item?: WorkspaceFileChoice) {
    if (!prepare || request) return;
    const items = resolve(item);
    if (!items) return;
    const reason = batchLimit(action, items);
    if (reason) {
      notify({ message: reason, tone: "error" });
      return;
    }
    const submit = prepare(action, items);
    if (action === "duplicate" || action === "trash") {
      setRequest({ action, items, submit });
      return;
    }
    void submit().then(
      () => {
        if (action === "open") clear();
        else notify({ message: "Copied " + items.length + " paths." });
      },
      (error: unknown) =>
        notify({
          tone: "error",
          message:
            error instanceof Error
              ? error.message
              : "Couldn’t use this selection.",
        }),
    );
  }
  function keys(
    event: KeyboardEvent<HTMLButtonElement>,
    item: WorkspaceFileChoice,
  ) {
    const path = item.relative;
    if (
      event.defaultPrevented ||
      event.nativeEvent.isComposing ||
      event.altKey ||
      event.currentTarget !== document.activeElement ||
      !container.current?.contains(event.currentTarget)
    )
      return false;
    const mod = isMac ? event.metaKey : event.ctrlKey;
    const key = event.key;
    function consume() {
      event.preventDefault();
      event.stopPropagation();
      return true;
    }
    if (!event.shiftKey && !event.ctrlKey && !event.metaKey) {
      if (key.toLowerCase() === "m" && move.begin) {
        if (!event.repeat) move.begin(item);
        return consume();
      }
      if (key.toLowerCase() === "d" && prepare) {
        if (!event.repeat) run("duplicate", item);
        return consume();
      }
    }
    if (!prepare) return false;
    if (key === "Escape" && picked) {
      clear();
      return consume();
    }
    if (mod && !event.shiftKey && key.toLowerCase() === "a") {
      all();
      return consume();
    }
    if (mod && !event.shiftKey && key === " ") {
      if (!event.repeat) select(path, "toggle");
      return consume();
    }
    if (
      event.shiftKey &&
      ["ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"].includes(
        key,
      )
    ) {
      const rows = visible(),
        index = rows.findIndex((row) => row.item.relative === path);
      const step = key.startsWith("Page")
        ? Math.max(1, Math.floor(rows.length / 10))
        : 1;
      const target =
        key === "Home"
          ? 0
          : key === "End"
            ? rows.length - 1
            : index + (key.endsWith("Up") ? -step : step);
      const next = rows[Math.max(0, Math.min(rows.length - 1, target))];
      if (next) {
        select(next.item.relative, mod ? "additive-range" : "range", path);
        next.element.querySelector("button")?.focus();
      }
      return consume();
    }
    if (
      !event.shiftKey &&
      !event.ctrlKey &&
      picked &&
      ((key === "Delete" && !event.metaKey) ||
        (key === "Backspace" && event.metaKey && isMac))
    ) {
      if (count && !event.repeat) run("trash");
      return consume();
    }
    return false;
  }
  const menu =
    picked && count > 0 ? (
      <BatchItems
        items={picked.items}
        clear={clear}
        run={run}
        move={move.begin ? () => move.begin?.() : undefined}
      />
    ) : null;
  const actions = prepare && (
    <>
      <MenuItem
        label={picked ? "Clear selection" : "Select multiple items"}
        icon={ListChecks}
        onSelect={() => {
          if (picked) clear();
          else
            pick({
              manual: true,
              state: createEmptyFileExplorerSelection(),
              items: [],
            });
        }}
      />
      <MenuItem
        label="Select all visible items"
        icon={ListChecks}
        onSelect={all}
      />
    </>
  );
  const bar = picked && (
    <div className="flex min-w-0 shrink-0 items-center gap-1 border-b px-2 py-1">
      <Text tone="muted" size="meta" role="status" full>
        {count ? count + " selected" : "Select items"}
      </Text>
      {menu && (
        <DropdownMenu>
          <MenuTrigger
            iconOnly
            label="Selection actions"
            size="sm"
            icon={Ellipsis}
          />
          <DropdownMenuContent align="end">{menu}</DropdownMenuContent>
        </DropdownMenu>
      )}
      <IconButton size="sm" label="Clear selection" onClick={clear}>
        <X />
      </IconButton>
    </div>
  );
  return {
    actions,
    move: move.begin,
    down: move.down,
    clear,
    bar,
    selected,
    click,
    register,
    keys,
    menu,
    copy: count
      ? (absolute: boolean) => run(absolute ? "copyAbsolute" : "copyRelative")
      : undefined,
    dialog:
      move.dialog ??
      (request && (
        <WorkspaceFileBatchDialog
          request={request}
          close={() => {
            setRequest(undefined);
          }}
        />
      )),
  };
}
