// Adapted from Orca 298e0587 useFileExplorer{DragDrop,RowDrag,DragExpand,
// MoveDrop}. MIT © 2026 Lovecast Inc. Misty's pointer gesture owns capture,
// preview, edge scroll, Escape, window blur and suppressing the trailing click.
// This keeps native OS file drops separate. No path goes into DataTransfer.
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type RefObject,
} from "react";
import { notify } from "../../feedback/Notices";
import { startGesture } from "../../hooks/pointer_gesture";
import {
  createDwell,
  usePointerDropTarget,
} from "../../hooks/use_pointer_reorder";
import {
  selectDeletionRoots,
  type WorkspaceFileChoice,
} from "./file_explorer_selection";
import {
  cannotEnter,
  moveConflict,
  moveLimit,
  rootFolder,
  type Folder,
  type MoveReview,
  type PrepareWorkspaceFileMove,
} from "./file_explorer_move";
import type { WorkspaceFileTreeProps } from "./WorkspaceFileTree";
import { WorkspaceFileMove } from "./WorkspaceFileMove";

const rowSelector = "[data-file-tree-row]";
type Row = WorkspaceFileChoice;
type Read = (node: HTMLElement) => Row | undefined;
type Drag = {
  id: string;
  item: Row;
  items: readonly Row[];
  roots: readonly Row[];
  dwell: ReturnType<typeof createDwell>;
  folders?: Folder[];
};

function targetAt(view: HTMLElement, x: number, y: number, read: Read) {
  // The pointer capture shield is on top of the tree. Only take an underlying
  // row inside this exact Explorer, never another pane's coincident paths.
  const hit = document
    .elementsFromPoint?.(x, y)
    .find((node) => view.contains(node));
  if (!hit) return;
  let node = hit.closest<HTMLElement>(rowSelector);
  if (node && !read(node)?.isDir)
    node = node.parentElement?.closest<HTMLElement>(rowSelector) ?? null;
  const box = node?.querySelector<HTMLElement>("[data-slot=tree-row]") ?? view;
  const folders: Folder[] = [];
  while (node && view.contains(node)) {
    const row = read(node);
    if (!row?.isDir || !row.expected?.trim()) return;
    folders.unshift(row);
    node = node.parentElement?.closest<HTMLElement>(rowSelector) ?? null;
  }
  return { folders, box };
}

export function useWorkspaceFileMoves({
  container,
  revision,
  prepare,
  list,
  read,
  resolve,
  expand,
  clear,
}: {
  container: RefObject<HTMLDivElement | null>;
  revision: string;
  prepare?: PrepareWorkspaceFileMove;
  list: WorkspaceFileTreeProps["list"];
  read: Read;
  resolve(item?: Row): readonly Row[] | undefined;
  expand(path: string): void;
  clear(): void;
}) {
  const [request, review] = useState<MoveReview>();
  const cancel = useRef<(() => void) | undefined>(undefined);
  const active = useRef<Drag | undefined>(undefined);
  const sequence = useRef(0);
  const scope = "explorer-" + useId();
  const enabled = !!prepare && !request;
  useLayoutEffect(
    () => () => {
      cancel.current?.();
      active.current = undefined;
    },
    [revision, enabled],
  );
  function begin(item?: Row, drop?: Drag) {
    if (!prepare || request) return;
    const items = resolve(item);
    if (!items) return;
    if (
      drop &&
      (items.length !== drop.items.length ||
        items.some((value, index) => {
          const before = drop.items[index]!;
          return (
            before.relative !== value.relative ||
            before.expected !== value.expected ||
            before.isDir !== value.isDir
          );
        }))
    ) {
      notify({
        tone: "error",
        message: "The selection changed. Review the items again.",
      });
      return;
    }
    const reason = moveLimit(items);
    if (reason) return notify({ tone: "error", message: reason });
    try {
      review({
        items,
        folders: drop?.folders ?? [],
        revision,
        submit: prepare(items),
      });
    } catch {
      notify({
        tone: "error",
        message: "The workspace changed. Review the items again.",
      });
    }
  }
  usePointerDropTarget(container, {
    scope,
    hit(x, y, drag) {
      const current = active.current;
      const view = container.current;
      if (!enabled || !view || !current || current.id !== drag.id) return null;
      current.folders = undefined;
      const hit = targetAt(view, x, y, read);
      if (!hit) return null;
      const folder = hit.folders.at(-1) ?? rootFolder;
      if (cannotEnter(current.roots, folder)) return null;
      current.dwell(folder.relative, expand);
      if (moveConflict(current.roots, folder)) return null;
      current.folders = hit.folders;
      const rect = hit.box.getBoundingClientRect();
      const count = current.roots.length;
      const label = folder.relative ? "Move here" : "Move to root";
      return {
        id: folder.relative,
        axis: "y",
        rect,
        box: true,
        after: false,
        label:
          rect.width > 160
            ? count > 1
              ? label + " (" + count + ")"
              : label
            : undefined,
      };
    },
    drop(drag, hit) {
      const current = active.current;
      active.current = undefined;
      if (
        current?.id === drag.id &&
        current.folders &&
        (current.folders.at(-1)?.relative ?? "") === hit.id
      )
        begin(current.item, current);
    },
  });
  function down(event: PointerEvent<HTMLDivElement>) {
    if (
      !enabled ||
      event.defaultPrevented ||
      event.button !== 0 ||
      !event.isPrimary ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey ||
      event.pointerType === "touch" ||
      !(event.target instanceof Element)
    )
      return;
    const button = event.target.closest("button");
    const row = button?.closest<HTMLElement>(rowSelector);
    if (
      !button ||
      !row ||
      !container.current?.contains(row) ||
      button !== row.querySelector("button") ||
      !button.closest("[data-reorder-handle]")
    )
      return;
    const item = read(row);
    if (!item) return;
    const items = resolve(item);
    if (!items || moveLimit(items)) return;
    const id = String(++sequence.current);
    const roots = selectDeletionRoots(items);
    active.current = { id, item, items, roots, dwell: createDwell(500) };
    cancel.current = startGesture(event, { id, scope, label: "Move preview" });
  }
  return {
    begin: prepare ? begin : undefined,
    down: prepare ? down : undefined,
    dialog: request && (
      <WorkspaceFileMove
        request={request}
        revision={prepare ? revision : ""}
        list={list}
        close={(done) => {
          review(undefined);
          if (done) {
            clear();
            const roots = selectDeletionRoots(request.items);
            notify({
              message:
                roots.length === 1
                  ? "Moved " + roots[0]!.relative + "."
                  : "Moved " + roots.length + " items.",
            });
          }
        }}
      />
    ),
  };
}
