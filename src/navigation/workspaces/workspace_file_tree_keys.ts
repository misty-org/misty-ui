// Adapted from Orca useFileExplorerKeys and file-explorer-keyboard-navigation.
// MIT © 2026 Lovecast Inc. See NOTICE.
import type { KeyboardEvent, RefObject } from "react";
import { notify } from "../../feedback/Notices";
import type { ExplorerSelection } from "./WorkspaceFileSelection";
export function replay(run: () => Promise<boolean>) {
  void run().catch((error: unknown) =>
    notify({
      tone: "error",
      message:
        error instanceof Error
          ? error.message
          : "Couldn’t replay the file action.",
    }),
  );
}
export function explorerKeys(
  event: KeyboardEvent<HTMLDivElement>,
  container: RefObject<HTMLDivElement | null>,
  selection: ExplorerSelection,
  onUndoFile?: () => Promise<boolean>,
  onRedoFile?: () => Promise<boolean>,
) {
  // Orca useFileExplorerKeys. Never consume editor, search, or dialog undo.
  if (
    !event.defaultPrevented &&
    !event.altKey &&
    !event.repeat &&
    !event.nativeEvent.isComposing &&
    event.target instanceof HTMLButtonElement &&
    event.target.closest("[data-file-tree-row]") &&
    container.current?.contains(event.target) &&
    event.metaKey !== event.ctrlKey
  ) {
    const key = event.key.toLowerCase();
    const action =
      key === "z"
        ? event.shiftKey
          ? onRedoFile
          : onUndoFile
        : key === "y" && event.ctrlKey && !event.shiftKey
          ? onRedoFile
          : undefined;
    if (action) {
      event.preventDefault();
      event.stopPropagation();
      replay(action);
      return;
    }
  }
  if (
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.defaultPrevented ||
    !(event.target instanceof HTMLButtonElement)
  )
    return;
  const row = event.target.closest<HTMLElement>("[data-file-tree-row]");
  if (!row || !container.current) return;
  const rows = Array.from(
    container.current.querySelectorAll<HTMLElement>("[data-file-tree-row]"),
  );
  const index = rows.indexOf(row);
  const expanded = event.target.getAttribute("aria-expanded");
  let next: HTMLElement | undefined;
  switch (event.key) {
    case "ArrowDown":
      next = rows[index + 1];
      break;
    case "ArrowUp":
      next = rows[index - 1];
      break;
    case "ArrowLeft":
      if (expanded === "true") event.target.click();
      else
        next =
          row.parentElement?.closest<HTMLElement>("[data-file-tree-row]") ??
          undefined;
      break;
    case "ArrowRight":
      if (expanded === "false") event.target.click();
      else if (expanded === "true")
        next =
          row.querySelector<HTMLElement>("[data-file-tree-row]") ?? undefined;
      break;
    case "PageDown":
    case "PageUp": {
      const stride = Math.max(1, Math.floor(rows.length / 10));
      next =
        rows[
          Math.min(
            rows.length - 1,
            Math.max(0, index + (event.key === "PageUp" ? -stride : stride)),
          )
        ];
      break;
    }
    case "Home":
      next = rows[0];
      break;
    case "End":
      next = rows.at(-1);
      break;
    default:
      return;
  }
  event.preventDefault();
  if (next) selection.clear();
  next?.querySelector("button")?.focus();
}
