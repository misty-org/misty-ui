// Adapted from Orca's editor/combined-diff/browse-files and pull-request-page/files.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { Eye, EyeOff, Folder, FolderOpen, List, ListTree } from "lucide-react";
import {
  useCombinedDiffTree,
  navigateCombinedTree,
} from "./use_combined_diff_tree";
import type { TreeOptions } from "./combined_diff_navigation";
import { useState, useLayoutEffect, useRef, type ReactNode } from "react";
import { SearchField } from "../../controls/SearchField";
import { IconButton } from "../../controls/IconButton";
import { Text } from "../../display/Text";
import { WorkingTreeFiles } from "./WorkingTreeFiles";

export function CombinedDiffFiles({
  files,
  selected,
  options,
  onOptions,
  onSelect,
  renderIcon,
  review,
}: {
  files: readonly { path: string; added: number; removed: number }[];
  selected: string | null;
  options: TreeOptions;
  onOptions(patch: Partial<TreeOptions>): void;
  onSelect(path: string): void;
  renderIcon?(name: string): ReactNode;
  review?: ReadonlyMap<string, boolean>;
}) {
  const [query, setQuery] = useState("");
  const { tree, includeViewed, width } = options;
  const { containerRef, separator, isResizing } = useCombinedDiffTree(
    width,
    onOptions,
  );
  const list = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (
      !selected ||
      !list.current ||
      list.current.contains(document.activeElement)
    )
      return;
    list.current
      .querySelector<HTMLElement>('[aria-pressed="true"]')
      ?.scrollIntoView?.({ block: "nearest" });
  }, [tree, includeViewed, selected]);
  const needle = query.trim().toLowerCase();
  const entries = files.filter(
    (file) =>
      (includeViewed || !review?.get(file.path)) &&
      file.path.toLowerCase().includes(needle),
  );
  return (
    <div
      ref={containerRef}
      className="relative flex min-h-0 min-w-0 max-w-full flex-1 @3xl/review:flex-none @3xl/review:border-r"
    >
      <nav
        aria-label="Changed files"
        className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
      >
        <div className="flex shrink-0 items-center gap-1 p-2">
          <SearchField
            aria-label="Filter changed files"
            placeholder="Filter files"
            containerClassName="min-w-0 flex-1"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                entries.length === 1 &&
                !event.nativeEvent.isComposing
              ) {
                // Selection moves focus to a fold button. Consume Enter here so
                // the browser cannot activate that button with the same key.
                event.preventDefault();
                event.stopPropagation();
                onSelect(entries[0]!.path);
              }
            }}
          />
          {review && (
            <IconButton
              label={includeViewed ? "Hide viewed files" : "Show viewed files"}
              aria-pressed={!includeViewed}
              onClick={() => onOptions({ includeViewed: !includeViewed })}
            >
              {includeViewed ? <Eye /> : <EyeOff />}
            </IconButton>
          )}
          <IconButton
            label={tree ? "Show as list" : "Show as tree"}
            onClick={() => onOptions({ tree: !tree })}
          >
            {tree ? <List /> : <ListTree />}
          </IconButton>
        </div>
        <div
          ref={list}
          onKeyDown={navigateCombinedTree}
          className="misty-scrollbar-stable min-h-0 flex-1 overflow-y-auto px-1 pb-2"
        >
          {entries.length ? (
            <WorkingTreeFiles
              area="base"
              tree={tree}
              entries={entries}
              selected={selected}
              onSelect={onSelect}
              viewed={review}
              renderIcon={(name, kind, open) =>
                kind === "file" ? (
                  renderIcon?.(name)
                ) : open ? (
                  <FolderOpen className="size-4" />
                ) : (
                  <Folder className="size-4" />
                )
              }
            />
          ) : (
            <Text size="meta" tone="muted" className="px-2">
              {needle ? "No matching files" : "All files viewed"}
            </Text>
          )}
        </div>
      </nav>
      <div
        role="separator"
        tabIndex={0}
        aria-label="Resize changed files"
        aria-orientation="vertical"
        className="absolute inset-y-0 -right-1 z-(--stack-float) hidden w-2 cursor-col-resize outline-none hover:bg-cream/10 focus-visible:bg-cream/10 data-[dragging=true]:bg-cream/10 @3xl/review:block"
        data-dragging={isResizing}
        {...separator}
      />
    </div>
  );
}
