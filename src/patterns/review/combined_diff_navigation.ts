// Adapted from Orca's pull-request-page/files/{active-section,view-restore},
// editor/combined-diff/{remember-view,scroll-viewport} and editor-view-state-cache.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { useLayoutEffect, useRef, useState } from "react";
import { type PRFileReview, usePRViewedFold } from "./PRViewedCheckbox";
import { COMBINED_DIFF_FILE_TREE_DEFAULT_WIDTH } from "./source-control/diff/combined-diff-file-tree-width";

export interface TreeOptions {
  tree: boolean;
  includeViewed: boolean;
  width: number;
}
interface Settings extends TreeOptions {
  showFiles: boolean;
  selected: string | null;
}
interface Anchor {
  scrollTop: number;
  index: number;
  offset: number;
}
interface Position {
  settings: Settings;
  overrides: ReadonlyMap<string, boolean>;
  anchor: Anchor;
}

const positions = new Map<string, Position>();
// No patches, search text, comments, provider state or persisted storage.
function remember(key: string, position: Position) {
  positions.delete(key);
  positions.set(key, position);
  if (positions.size > 12) {
    const first = positions.keys().next();
    if (!first.done) positions.delete(first.value);
  }
}

const defaults: Settings = {
  showFiles: false,
  selected: null,
  tree: true,
  includeViewed: true,
  width: COMBINED_DIFF_FILE_TREE_DEFAULT_WIDTH,
};

function sectionAtTop(
  container: HTMLElement,
  rows: NodeListOf<HTMLElement>,
): Anchor {
  const scrollTop = container.scrollTop;
  const top = container.getBoundingClientRect().top;
  let low = 0;
  let high = rows.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (rows[mid].getBoundingClientRect().top <= top + 1) low = mid + 1;
    else high = mid;
  }
  const index = low - 1;
  return {
    scrollTop,
    index,
    offset: index < 0 ? 0 : top - rows[index].getBoundingClientRect().top,
  };
}

type File = { path: string };

export function useCombinedDiffNavigation(
  files: readonly File[],
  key?: string,
  review?: PRFileReview,
  filesCollapsed?: boolean,
) {
  // The caller remounts when the revision or file shape changes.
  const [seed] = useState(() => (key ? positions.get(key) : undefined));
  const [settings, set] = useState(seed?.settings ?? defaults);
  const change = (patch: Partial<Settings>) =>
    set((previous) => ({ ...previous, ...patch }));
  const fold = usePRViewedFold(review, filesCollapsed, seed?.overrides);
  const latest = useRef({ settings, overrides: fold.overrides });
  useLayoutEffect(() => {
    latest.current = { settings, overrides: fold.overrides };
  }, [settings, fold.overrides]);

  const scroll = useRef<HTMLDivElement>(null);
  const pending = useRef(seed?.anchor);
  const anchor = useRef<Anchor>(
    seed?.anchor ?? { scrollTop: 0, index: 0, offset: 0 },
  );
  const [jump, setJump] = useState<string>();
  const [restore, setRestore] = useState(0);

  useLayoutEffect(() => {
    const container = scroll.current;
    if (!container || !files.length) return;
    const rows = container.querySelectorAll<HTMLElement>("[data-diff-file]");
    let scrollFrame = 0;
    let restoreFrame = 0;
    let tries = 0;
    let stable = 0;
    const stop = () => {
      pending.current = undefined;
      cancelAnimationFrame(restoreFrame);
    };
    const capture = () => {
      if (pending.current || !container.clientHeight) return;
      anchor.current = sectionAtTop(container, rows);
      const path = files[anchor.current.index]?.path;
      if (path && path !== latest.current.settings.selected)
        set((previous) => ({ ...previous, selected: path }));
    };
    const onScroll = () => {
      if (pending.current || scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        capture();
      });
    };
    const restorePosition = () => {
      const saved = pending.current;
      if (!saved || !container.clientHeight) return;
      const row = rows[saved.index];
      // Restore the file first. Layout, folding and soft wrap can change its
      // preceding height, even with the same patch. Fall back to a raw offset.
      const target = row
        ? container.scrollTop +
          row.getBoundingClientRect().top -
          container.getBoundingClientRect().top +
          saved.offset
        : saved.scrollTop;
      const limit = Math.max(
        0,
        container.scrollHeight - container.clientHeight,
      );
      container.scrollTop = Math.max(0, Math.min(limit, target));
      // A code section can acquire its height one frame after its header.
      // Stop immediately on personal input, even while the layout settles.
      stable =
        Math.abs(container.scrollTop - target) <= 1 &&
        (!row || row.clientHeight > 0)
          ? stable + 1
          : 0;
      if (stable >= 3 || ++tries >= 30) {
        pending.current = undefined;
        anchor.current = sectionAtTop(container, rows);
      } else restoreFrame = requestAnimationFrame(restorePosition);
    };
    restorePosition();
    container.addEventListener("scroll", onScroll, { passive: true });
    const inputs = ["pointerdown", "wheel", "touchstart", "keydown"] as const;
    for (const event of inputs)
      container.addEventListener(event, stop, { passive: true });
    const observer =
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver(() => {
            if (pending.current && container.clientHeight) {
              cancelAnimationFrame(restoreFrame);
              restorePosition();
            }
          });
    observer?.observe(container);
    return () => {
      for (const event of inputs) container.removeEventListener(event, stop);
      container.removeEventListener("scroll", onScroll);
      observer?.disconnect();
      cancelAnimationFrame(scrollFrame);
      cancelAnimationFrame(restoreFrame);
      // A hidden container reports zero; an in-progress restore is only a
      // clamped intermediate. Neither should replace the actual destination.
      if (!pending.current && container.clientHeight)
        anchor.current = sectionAtTop(container, rows);
      if (key)
        remember(key, {
          settings: latest.current.settings,
          overrides: new Map(latest.current.overrides.current),
          anchor: pending.current ?? anchor.current,
        });
    };
  }, [files, key, restore]);

  useLayoutEffect(() => {
    if (!jump || !scroll.current) return;
    const index = files.findIndex((file) => file.path === jump);
    const section =
      scroll.current.querySelectorAll<HTMLElement>("[data-diff-file]")[index];
    section
      ?.querySelector<HTMLElement>(".misty-diff-view-fold")
      ?.focus({ preventScroll: true });
    section?.scrollIntoView?.({ block: "start" });
    setJump(undefined);
  }, [jump, files]);

  const browsing = settings.showFiles && files.length > 0;
  const toggleFiles = () => {
    if (browsing && !scroll.current?.clientWidth) {
      pending.current = anchor.current;
      setRestore((n) => n + 1);
    }
    change({ showFiles: !browsing });
  };
  const select = (path: string) => {
    if (!files.some((file) => file.path === path)) return;
    pending.current = undefined;
    change({ selected: path, showFiles: !!scroll.current?.clientWidth });
    fold.toggle([path], false);
    setJump(path);
  };
  return { ...fold, scroll, settings, browsing, change, toggleFiles, select };
}
