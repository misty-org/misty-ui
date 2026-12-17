// Adapted from Orca status-bar/workspace-storage/WorkspaceSpaceCompactPanel
// and WorkspaceSpaceManagerPanel. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { useState } from "react";
import {
  ArrowDownWideNarrow,
  ChevronDown,
  ChevronRight,
  HardDrive,
  RefreshCw,
  X,
} from "lucide-react";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { Pressable } from "../../controls/Pressable";
import { SearchField } from "../../controls/SearchField";
import { Text } from "../../display/Text";
import { Meter } from "../../feedback/Progress";
import { formatBytes } from "./workspace-storage/format-bytes";

export type WorkspaceStorageRow = {
  id: string;
  name: string;
  archived?: boolean;
  result?: { bytes: number; files: number; partial: boolean };
};

export interface WorkspaceStoragePanelProps {
  count: number;
  rows?: readonly WorkspaceStorageRow[];
  progress?: { completed: number; total: number };
  cancelled?: boolean;
  onScan(): void;
  onCancel(): void;
  onOpen(id: string): void;
}

/** Never add nested workspace totals together or imply a folder can be removed. */
export function WorkspaceStoragePanel({
  count,
  rows,
  progress,
  cancelled,
  onScan,
  onCancel,
  onOpen,
}: WorkspaceStoragePanelProps) {
  const [expanded, setExpanded] = useState(true);
  const [query, setQuery] = useState("");
  const [bySize, setBySize] = useState(true);
  if (!count) return null;
  const available = rows?.filter((row) => row.result).length ?? 0;
  const status = progress
    ? `Scanning ${progress.completed + 1} of ${progress.total}`
    : cancelled
      ? "Scan cancelled"
      : rows
        ? available === rows.length
          ? `${available} ${available === 1 ? "workspace" : "workspaces"} scanned`
          : `${available} scanned, ${rows.length - available} unavailable`
        : `${count} linked ${count === 1 ? "workspace" : "workspaces"}`;
  const filter = query.trim().toLocaleLowerCase();
  const ordered = rows
    ?.filter((row) => row.name.toLocaleLowerCase().includes(filter))
    .sort(
      (a, b) =>
        (bySize ? (b.result?.bytes ?? -1) - (a.result?.bytes ?? -1) : 0) ||
        a.name.localeCompare(b.name),
    );
  const biggest =
    rows?.reduce(
      (maximum, row) => Math.max(maximum, row.result?.bytes ?? 0),
      0,
    ) ?? 0;
  return (
    <section
      aria-label="Workspace storage"
      className="flex min-w-0 flex-col gap-1 rounded-lg border p-2"
    >
      <div className="flex min-w-0 items-center gap-1">
        <HardDrive aria-hidden className="shrink-0 text-cream-muted" />
        <div className="flex min-w-0 flex-1 flex-col">
          <Text size="control" weight="medium" full>
            Workspace storage
          </Text>
          <Text
            size="meta"
            tone="muted"
            full
            role="status"
            aria-live={progress ? "off" : "polite"}
          >
            {status}
          </Text>
        </div>
        {progress ? (
          <IconButton label="Cancel workspace scan" onClick={onCancel}>
            <X />
          </IconButton>
        ) : rows ? (
          <IconButton label="Rescan workspace storage" onClick={onScan}>
            <RefreshCw />
          </IconButton>
        ) : (
          <Button onClick={onScan}>Scan</Button>
        )}
        {rows && (
          <IconButton
            label={expanded ? "Hide workspace sizes" : "Show workspace sizes"}
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? <ChevronDown /> : <ChevronRight />}
          </IconButton>
        )}
      </div>
      {progress && (
        <Meter
          label="Workspace scan progress"
          share={progress.completed / progress.total}
        />
      )}
      {rows && expanded && (
        <>
          <Text size="meta" tone="muted" wrap>
            {progress || cancelled ? "Showing the previous scan. " : ""}
            Estimated file sizes in each linked folder. Shared files may appear
            in more than one workspace.
          </Text>
          {rows.length > 3 && (
            <div className="flex min-w-0 gap-1">
              <SearchField
                framed
                containerClassName="min-w-0 flex-1"
                aria-label="Filter workspace sizes"
                placeholder="Filter workspaces"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onClear={() => setQuery("")}
              />
              <IconButton
                label="Sort by size"
                aria-pressed={bySize}
                variant={bySize ? "secondary" : "quiet"}
                onClick={() => setBySize(!bySize)}
              >
                <ArrowDownWideNarrow />
              </IconButton>
            </div>
          )}
          {ordered?.map(({ id, name, archived, result }) => (
            <Pressable
              key={id}
              wash="row"
              aria-label={"Open workspace " + name}
              onClick={() => onOpen(id)}
              className="flex min-h-8 min-w-0 flex-col gap-1 rounded-md px-1.5 py-1 text-left"
            >
              <div className="flex w-full min-w-0 items-center gap-1.5">
                <Text full size="control" className="min-w-0 flex-1">
                  {name}
                </Text>
                {archived && (
                  <Text size="meta" tone="muted">
                    Archived
                  </Text>
                )}
                <Text
                  size="meta"
                  tone="muted"
                  className="shrink-0 tabular-nums"
                >
                  {result
                    ? (result.partial ? "≥ " : "") + formatBytes(result.bytes)
                    : "Unavailable"}
                </Text>
              </div>
              {result && biggest > 0 && (
                <Meter
                  label={name + " relative size"}
                  share={result.bytes / biggest}
                />
              )}
              {result?.partial && (
                <Text size="caption" tone="waiting">
                  Partial scan
                </Text>
              )}
            </Pressable>
          ))}
          {!ordered?.length && (
            <Text size="meta" tone="muted">
              No matching workspaces.
            </Text>
          )}
        </>
      )}
    </section>
  );
}
