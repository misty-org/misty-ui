// Adapted from Orca's use-combined-diff-file-tree-resize and file tree navigation.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { useLayoutEffect, useState, type KeyboardEvent } from "react";
import { designPx, uiPx } from "../../lib/ui_scale";
import { useSidebarResize } from "../../navigation/workbench/use_sidebar_resize";
import type { TreeOptions } from "./combined_diff_navigation";
import {
  clampCombinedDiffFileTreeWidth,
  COMBINED_DIFF_FILE_TREE_DEFAULT_WIDTH,
  COMBINED_DIFF_FILE_TREE_RESIZE_STEP,
  computeCombinedDiffFileTreeWidthBounds,
} from "./source-control/diff/combined-diff-file-tree-width";

export function useCombinedDiffTree(
  width: number,
  change: (patch: Partial<TreeOptions>) => void,
) {
  const [available, setAvailable] = useState(0);
  const bounds = computeCombinedDiffFileTreeWidthBounds(available);
  const visible = clampCombinedDiffFileTreeWidth(width, available);
  const { containerRef, onResizeStart, isResizing } =
    useSidebarResize<HTMLDivElement>({
      isOpen: true,
      minWidth: uiPx(bounds.minWidth),
      maxWidth: uiPx(bounds.maxWidth),
      width: uiPx(visible),
      deltaSign: 1,
      setWidth: (next) => change({ width: designPx(next) }),
    });
  useLayoutEffect(() => {
    const container = containerRef.current?.parentElement;
    if (!container) return;
    const measure = () => setAvailable(designPx(container.clientWidth));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, [containerRef]);
  const move = (next: number) =>
    change({ width: clampCombinedDiffFileTreeWidth(next, available) });
  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    event.stopPropagation();
    const direction = event.key === "ArrowLeft" ? -1 : 1;
    move(
      visible +
        direction *
          COMBINED_DIFF_FILE_TREE_RESIZE_STEP *
          (event.shiftKey ? 2 : 1),
    );
  };
  return {
    containerRef,
    isResizing,
    separator: {
      "aria-valuenow": Math.round(uiPx(visible)),
      "aria-valuemax": Math.round(uiPx(bounds.maxWidth)),
      "aria-valuemin": Math.round(uiPx(bounds.minWidth)),
      onMouseDown: onResizeStart,
      onKeyDown: keys,
      onDoubleClick: () => move(COMBINED_DIFF_FILE_TREE_DEFAULT_WIDTH),
    },
  };
}

// Only tree entries participate. Leave filter text, action shortcuts and
// native Enter/Space activation to their respective controls.
export function navigateCombinedTree(event: KeyboardEvent<HTMLElement>) {
  if (
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.defaultPrevented
  )
    return;
  const rows = Array.from(
    event.currentTarget.querySelectorAll<HTMLElement>("[data-review-depth]"),
  );
  const index = rows.indexOf(event.target as HTMLElement);
  if (index < 0) return;
  const row = rows[index];
  const depth = Number(row.dataset.reviewDepth);
  let target: HTMLElement | undefined;
  switch (event.key) {
    case "Home":
      target = rows[0];
      break;
    case "End":
      target = rows.at(-1);
      break;
    case "ArrowDown":
      target = rows[index + 1];
      break;
    case "ArrowUp":
      target = rows[index - 1];
      break;
    case "ArrowLeft":
      if (row.getAttribute("aria-expanded") === "true") row.click();
      else
        target = rows
          .slice(0, index)
          .reverse()
          .find((candidate) => Number(candidate.dataset.reviewDepth) < depth);
      break;
    case "ArrowRight":
      if (row.getAttribute("aria-expanded") === "false") row.click();
      else if (Number(rows[index + 1]?.dataset.reviewDepth) > depth)
        target = rows[index + 1];
      break;
    default:
      return;
  }
  event.preventDefault();
  event.stopPropagation();
  target?.focus();
}
