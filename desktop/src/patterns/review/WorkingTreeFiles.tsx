import { useMemo, useState, type ReactNode } from "react";
import {
  Check,
  ChevronRight,
  ChevronDown,
  Minus,
  Plus,
  Undo2,
  FileCheck,
} from "lucide-react";
import { Pressable } from "../../controls/Pressable";
import { IconButton } from "../../controls/IconButton";
import { RowTools } from "../../controls/RowTools";
import { OverflowFadeText } from "../../layout/OverflowFadeText";
import { Badge } from "../../display/Badge";
import { RowItem } from "../../display/RowItem";
import { Text } from "../../display/Text";
import { ToolPath } from "../ToolTimeline";
import {
  buildSourceControlTree,
  compactSourceControlTree,
  flattenSourceControlTree,
  collectSourceControlTreeFileEntries,
} from "./source-control/listing/source-control-tree";
import {
  entryMark,
  workingTreeHeadings as headings,
  type WorkingTreeArea as Area,
  type WorkingTreeEntry,
} from "@misty-ui/shared/patterns/review/workingTreeEntries";
export type { WorkingTreeEntry } from "@misty-ui/shared/patterns/review/workingTreeEntries";

const tones = {
  conflicts: "danger",
  staged: "added",
  unstaged: "changed",
  untracked: "muted",
  base: "muted",
} as const;
export interface WorkingTreeFilesProps {
  area: Area;
  entries: WorkingTreeEntry[];
  selected: string | null;
  viewed?: ReadonlyMap<string, boolean>;
  tree: boolean;
  filtered?: boolean;
  busy?: boolean;
  onSelect(path: string): void;
  renderIcon?(name: string, kind: "file" | "folder", open?: boolean): ReactNode;
  onStage?(paths: string[]): void;
  onDiscard?(path: string): void;
  onResolve?(path: string): void;
}

function FileStats({ entry }: { entry: WorkingTreeEntry }) {
  const { code, tone } = entryMark(entry.status);
  return (
    <span className="flex shrink-0 items-center gap-1.5 tabular-nums">
      {!!entry.added && (
        <Text size="caption" tone="added">
          +{entry.added}
        </Text>
      )}
      {!!entry.removed && (
        <Text size="caption" tone="removed">
          -{entry.removed}
        </Text>
      )}
      {code && (
        <Badge tone={tone} className="w-(--ui-tag-size) justify-center px-0">
          {code === "?" ? "U" : code}
        </Badge>
      )}
    </span>
  );
}

/** Changes grouped by stage. A directory action applies only to the displayed set of paths. */
export function WorkingTreeFiles({
  area,
  entries,
  selected,
  viewed,
  tree,
  filtered,
  busy,
  onSelect,
  renderIcon,
  onStage,
  onDiscard,
  onResolve,
}: WorkingTreeFilesProps) {
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const roots = useMemo(
    () =>
      tree
        ? compactSourceControlTree(buildSourceControlTree(area, entries))
        : [],
    [area, entries, tree],
  );
  const rows = tree
    ? flattenSourceControlTree(roots, collapsed)
    : entries.map((entry) => ({
        type: "file" as const,
        key: entry.path,
        path: entry.path,
        entry,
        depth: 0,
        name: entry.path.split("/").at(-1) ?? entry.path,
      }));
  const stage = area === "staged" ? "Unstage" : "Stage";
  const StageIcon = area === "staged" ? Minus : Plus;
  if (!entries.length) return null;
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex min-w-0 items-center justify-between px-2 py-1">
        <Text size="meta" weight="medium" tone={tones[area]}>
          {headings[area]} ({entries.length})
        </Text>
        {onStage && area !== "conflicts" && (
          <IconButton
            label={
              stage +
              (filtered ? " matching " : " all ") +
              headings[area].toLowerCase() +
              " files"
            }
            disabled={busy}
            onClick={() => onStage(entries.map((e) => e.path))}
          >
            <StageIcon />
          </IconButton>
        )}
      </div>
      {rows.map((node) => {
        const indent = node.depth
          ? { paddingInlineStart: `calc(var(--ui-row-inset) + ${Math.min(6, node.depth) * 12}px)` }
          : undefined;
        if (node.type === "directory") {
          const open = !collapsed.has(node.key);
          const Chevron = open ? ChevronDown : ChevronRight;
          return (
            <RowItem key={node.key} hover="row" style={indent}>
              <Pressable
                data-review-depth={area === "base" ? node.depth : undefined}
                aria-expanded={open}
                aria-label={node.path}
                className="flex min-w-0 flex-1 items-center gap-(--ui-row-gap) self-stretch text-left after:absolute after:inset-0 after:rounded-md after:content-['']"
                onClick={() =>
                  setCollapsed((prev) => {
                    const next = new Set(prev);
                    if (open) next.add(node.key);
                    else next.delete(node.key);
                    return next;
                  })
                }
              >
                <Chevron
                  className="size-(--ui-icon-detail) shrink-0"
                  aria-hidden
                />
                {renderIcon?.(node.name, "folder", open)}
                <Text size="control" full>
                  {node.name}
                </Text>
                <Text size="caption" tone="muted">
                  {node.fileCount}
                </Text>
              </Pressable>
              {onStage && area !== "conflicts" && (
                <RowTools reveal="hover">
                  <IconButton
                    label={stage + " folder " + node.path}
                    disabled={busy}
                    onClick={() =>
                      onStage(
                        collectSourceControlTreeFileEntries(node).map(
                          (e) => e.path,
                        ),
                      )
                    }
                  >
                    <StageIcon />
                  </IconButton>
                </RowTools>
              )}
            </RowItem>
          );
        }
        const { entry } = node;
        return (
          <RowItem
            key={node.key}
            hover="row"
            selected={selected === entry.path}
            style={indent}
          >
            <Pressable
              aria-label={
                viewed?.get(entry.path) ? entry.path + ", viewed" : entry.path
              }
              data-review-depth={area === "base" ? node.depth : undefined}
              aria-pressed={selected === entry.path}
              onClick={() => onSelect(entry.path)}
              className="flex min-w-0 flex-1 items-center gap-(--ui-row-gap) self-stretch text-left after:absolute after:inset-0 after:rounded-md after:content-['']"
            >
              {tree && (
                <span
                  aria-hidden
                  className="size-(--ui-icon-detail) shrink-0"
                />
              )}
              {renderIcon?.(node.name, "file")}
              <OverflowFadeText className="min-w-0 flex-1 text-control">
                <ToolPath path={tree ? node.name : entry.path} />
              </OverflowFadeText>
              {viewed?.get(entry.path) && (
                <Check
                  aria-hidden
                  className="size-3.5 shrink-0 text-tone-green"
                />
              )}
              {area === "conflicts" ? (
                <Badge tone="red">Unmerged</Badge>
              ) : (
                <FileStats entry={entry} />
              )}
            </Pressable>
            {area === "conflicts" && onResolve && (
              <RowTools reveal="hover">
                <IconButton
                  label={"Resolve " + entry.path}
                  disabled={busy}
                  onClick={() => onResolve(entry.path)}
                >
                  <FileCheck />
                </IconButton>
              </RowTools>
            )}
            {area !== "conflicts" && (onDiscard || onStage) && (
              <RowTools reveal="hover">
                {onDiscard && (
                  <IconButton
                    label={
                      (area === "untracked" ? "Delete " : "Discard ") +
                      entry.path
                    }
                    disabled={busy}
                    onClick={() => onDiscard(entry.path)}
                  >
                    <Undo2 />
                  </IconButton>
                )}
                {onStage && (
                  <IconButton
                    label={stage + " " + entry.path}
                    disabled={busy}
                    onClick={() => onStage([entry.path])}
                  >
                    <StageIcon />
                  </IconButton>
                )}
              </RowTools>
            )}
          </RowItem>
        );
      })}
    </div>
  );
}
