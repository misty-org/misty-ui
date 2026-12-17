// Orca 298e0587 components/artifacts/{use-artifact-list-selection,
// artifact-list-search,ArtifactListSelectionBar}. MIT © 2026 Lovecast Inc.
// Keep selection independent of the open preview and use only visible rows.
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Button } from "../../controls/Button";
import { Checkbox } from "../../controls/Checkbox";
import { FieldError } from "../../controls/Field";
import { SearchField } from "../../controls/SearchField";
import { Text } from "../../display/Text";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "../../overlays/Dialog";

export type LibraryExportItem = {
  id: string;
  name: string;
  version: number;
  size: number;
  type: string;
};
export const libraryExportLimit = { count: 100, bytes: 32 * 1024 * 1024 };

function toggleRange(
  checked: ReadonlySet<string>,
  visible: string[],
  anchor: string | undefined,
  id: string,
) {
  const add = !checked.has(id);
  const index = visible.indexOf(id);
  if (index < 0) return checked;
  const start = anchor ? visible.indexOf(anchor) : -1;
  const keys =
    start === -1
      ? [id]
      : visible.slice(Math.min(index, start), Math.max(index, start) + 1);
  const next = new Set(checked);
  for (const key of keys) {
    if (add) next.add(key);
    else next.delete(key);
  }
  return next;
}
const key = (file: LibraryExportItem) =>
  JSON.stringify([file.id, file.name, file.version, file.size]);
export function ArtifactSelectionDialog({
  rows,
  formatSize,
  onDownload,
  onClose,
}: {
  rows: LibraryExportItem[];
  formatSize(n: number): string;
  onDownload(
    selected: LibraryExportItem[],
    signal: AbortSignal,
    progress: (completed: number) => void,
  ): Promise<void>;
  onClose(): void;
}) {
  const [query, search] = useState("");
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set());
  const [anchor, setAnchor] = useState<string>();
  const [limit, show] = useState(100);
  const [progress, report] = useState<number>();
  const [error, setError] = useState<string>();
  const action = useRef<AbortController | null>(null);
  const busy = progress !== undefined;
  useLayoutEffect(
    () => () => {
      action.current?.abort();
      action.current = null;
    },
    [],
  );
  // Restrict pasted filters before normalizing, and never select hidden rows.
  const overflow = new TextEncoder().encode(query).byteLength > 2048;
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (overflow) return [];
    return rows.filter(
      (row) => !q || [row.name, row.type].join("\n").toLowerCase().includes(q),
    );
  }, [query, rows, overflow]);
  const shown = visible.slice(0, limit);
  const ids = shown.map(key);
  const current = shown.filter((row) => checked.has(key(row)));
  if (current.length !== checked.size) setChecked(new Set(current.map(key)));
  if (anchor && !ids.includes(anchor)) setAnchor(undefined);
  const count = current.length;
  const total = current.reduce((sum, file) => sum + file.size, 0);
  const all =
    count === 0 ? false : count === shown.length ? true : "indeterminate";
  const blocked =
    total > libraryExportLimit.bytes || count > libraryExportLimit.count;
  function clear() {
    setChecked(new Set());
    setAnchor(undefined);
    setError(undefined);
  }
  function close() {
    action.current?.abort();
    action.current = null;
    onClose();
  }
  async function download() {
    if (action.current || !count || blocked) return;
    const token = new AbortController();
    action.current = token;
    setError(undefined);
    report(0);
    try {
      await onDownload(current, token.signal, (n) => {
        if (!token.signal.aborted) report(n);
      });
      if (!token.signal.aborted) onClose();
    } catch {
      if (!token.signal.aborted)
        setError(
          "Couldn’t download these versions. Check the selected files and your access, then try again.",
        );
    } finally {
      if (action.current === token) {
        action.current = null;
        report(undefined);
      }
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent size="md" layout="scroll">
        <DialogHeader>
          <DialogTitle>Download files as ZIP</DialogTitle>
          <DialogDescription>
            Select up to 100 files totaling 32 MB. Shift-click to select a
            range.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="flex min-w-0 flex-col gap-2">
          <SearchField
            aria-label="Filter files"
            placeholder="Search by name or type"
            value={query}
            disabled={busy}
            onChange={(event) => {
              search(event.target.value.slice(0, 2049));
              show(100);
            }}
          />
          <div className="flex min-w-0 items-center gap-2">
            <Checkbox
              aria-label="Select visible files"
              disabled={busy || !shown.length}
              checked={all}
              onCheckedChange={() => {
                setChecked(new Set(all === true ? [] : ids));
                setAnchor(undefined);
                setError(undefined);
              }}
            />
            <Text size="control" className="flex-1" role="status">
              {count} selected ({formatSize(total)})
            </Text>
            <Button
              variant="quiet"
              size="sm"
              disabled={busy || !count}
              onClick={clear}
            >
              Clear
            </Button>
          </div>
          <div className="min-h-0 max-h-[44dvh] overflow-y-auto">
            {shown.map((row) => {
              const id = key(row);
              return (
                <label
                  key={id}
                  className="flex min-w-0 cursor-pointer items-center gap-2 rounded-sm py-1.5 hover:bg-row-hover"
                >
                  <Checkbox
                    checked={checked.has(id)}
                    disabled={busy}
                    aria-label={"Select " + row.name}
                    onClick={(event) => {
                      setChecked(
                        toggleRange(
                          checked,
                          ids,
                          event.shiftKey ? anchor : undefined,
                          id,
                        ),
                      );
                      setAnchor(id);
                      setError(undefined);
                    }}
                  />
                  <Text size="control" className="min-w-0 flex-1 truncate">
                    {row.name}
                  </Text>
                  <Text size="caption" tone="muted">
                    v{row.version}
                  </Text>
                  <Text size="caption" tone="muted">
                    {formatSize(row.size)}
                  </Text>
                </label>
              );
            })}
            {!shown.length && !overflow && (
              <Text size="meta" tone="muted">
                No matching files
              </Text>
            )}
            {visible.length > shown.length && (
              <Button
                variant="quiet"
                disabled={busy}
                onClick={() => show(limit + 100)}
              >
                Show more files
              </Button>
            )}
          </div>
          <FieldError
            message={
              overflow
                ? "Shorten your search."
                : blocked
                  ? "Choose fewer files or a smaller total size."
                  : error
            }
          />
        </DialogBody>
        <DialogFooter>
          <Button variant="quiet" onClick={close}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!count || busy || blocked}
            onClick={() => void download()}
          >
            {busy ? "Preparing " + progress + " of " + count : "Download ZIP"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
