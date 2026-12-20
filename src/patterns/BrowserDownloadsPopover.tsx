import {
  Download,
  FolderOpen,
  Pause,
  Play,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "../controls/Button";
import { IconButton } from "../controls/IconButton";
import { Text } from "../display/Text";
import { Popover, PopoverContent, PopoverTrigger } from "../overlays/Popover";

export type BrowserDownloadStatus =
  | "inProgress"
  | "paused"
  | "completed"
  | "cancelled"
  | "interrupted";

export interface BrowserDownloadItem {
  id: string;
  suggestedName: string;
  destinationPath: string;
  receivedBytes: number;
  totalBytes?: number | null;
  percentComplete: number;
  state: BrowserDownloadStatus;
  agentId?: string | null;
}

export interface BrowserDownloadsPopoverProps {
  downloads: readonly BrowserDownloadItem[];
  onPause?(id: string): void;
  onResume?(id: string): void;
  onCancel?(id: string): void;
  onReveal?(path: string): void;
  onClearCompleted?(): void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function BrowserDownloadsPopover({
  downloads,
  onPause,
  onResume,
  onCancel,
  onReveal,
  onClearCompleted,
}: BrowserDownloadsPopoverProps) {
  const activeCount = downloads.filter(
    (d) => d.state === "inProgress" || d.state === "paused",
  ).length;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <IconButton
          size="sm"
          variant="quiet"
          count={activeCount}
          label="Downloads"
        >
          <Download />
        </IconButton>
      </PopoverTrigger>
      <PopoverContent align="end" size="lg" aria-label="Downloads">
        <div className="flex min-w-0 items-center justify-between gap-2 pb-1">
          <Text size="control" weight="medium">
            Downloads
          </Text>
          {onClearCompleted && downloads.length > 0 ? (
            <Button size="sm" variant="quiet" icon={Trash2} onClick={onClearCompleted}>
              Clear
            </Button>
          ) : null}
        </div>

        <div className="flex max-h-64 flex-col gap-1.5 overflow-y-auto">
          {downloads.length === 0 ? (
            <Text size="caption" tone="muted" className="py-3 text-center">
              No downloads yet.
            </Text>
          ) : (
            downloads.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-1 rounded-md px-2 py-1.5 hover:bg-row-hover"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <Text size="control" className="truncate">
                      {item.suggestedName}
                    </Text>
                    <Text size="caption" tone="muted" className="truncate">
                      {item.state === "completed"
                        ? formatBytes(item.receivedBytes)
                        : item.state === "cancelled"
                          ? "Cancelled"
                          : item.state === "interrupted"
                            ? "Interrupted"
                            : item.totalBytes
                              ? `${formatBytes(item.receivedBytes)} / ${formatBytes(item.totalBytes)}`
                              : formatBytes(item.receivedBytes)}
                      {item.agentId ? " · Agent" : ""}
                    </Text>
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    {item.state === "inProgress" && onPause ? (
                      <IconButton
                        size="sm"
                        variant="quiet"
                        label={`Pause ${item.suggestedName}`}
                        onClick={() => onPause(item.id)}
                      >
                        <Pause />
                      </IconButton>
                    ) : null}
                    {item.state === "paused" && onResume ? (
                      <IconButton
                        size="sm"
                        variant="quiet"
                        label={`Resume ${item.suggestedName}`}
                        onClick={() => onResume(item.id)}
                      >
                        <Play />
                      </IconButton>
                    ) : null}
                    {(item.state === "inProgress" || item.state === "paused") && onCancel ? (
                      <IconButton
                        size="sm"
                        variant="quiet"
                        label={`Cancel ${item.suggestedName}`}
                        onClick={() => onCancel(item.id)}
                      >
                        <X />
                      </IconButton>
                    ) : null}
                    {item.state === "completed" && onReveal ? (
                      <IconButton
                        size="sm"
                        variant="quiet"
                        label={`Show ${item.suggestedName}`}
                        onClick={() => onReveal(item.destinationPath)}
                      >
                        <FolderOpen />
                      </IconButton>
                    ) : null}
                  </div>
                </div>
                {item.state === "inProgress" || item.state === "paused" ? (
                  <div className="h-1 w-full overflow-hidden rounded-full bg-charcoal-border">
                    <div
                      className="h-full bg-cream transition-all"
                      style={{
                        width: `${Math.max(0, Math.min(100, item.percentComplete))}%`,
                      }}
                    />
                  </div>
                ) : null}
              </div>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
