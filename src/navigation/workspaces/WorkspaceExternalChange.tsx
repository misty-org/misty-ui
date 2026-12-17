// Adapted from Orca editor/external-changes/{ExternalFileChangeBanner,
// ExternalFileChangeCompareDialog}. MIT, Copyright (c) 2026 Lovecast Inc.
import { Button } from "../../controls/Button";
import { Text } from "../../display/Text";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogHeader,
  DialogBody,
  DialogFooter,
} from "../../overlays/Dialog";
import { DiffView } from "../../patterns/DiffView";

export type WorkspaceDiskAction =
  "compare" | "keep" | "reload" | "overwrite" | "retry" | "copy";
export interface WorkspaceDiskReview {
  path: string;
  before: string;
  after: string;
  stale: boolean;
}

export function WorkspaceExternalChange({
  blocked,
  busy,
  review,
  dirty,
  onAction,
  onClose,
}: {
  blocked?: "nontext" | "unavailable";
  busy: boolean;
  review?: WorkspaceDiskReview;
  dirty: boolean;
  onAction(action: WorkspaceDiskAction): void;
  onClose(): void;
}) {
  const message =
    blocked === "unavailable"
      ? "The file is missing or can’t be read. Your editor still has the last copy."
      : blocked === "nontext"
        ? "This file can no longer be edited as text. Your editor still has the last copy."
        : "This file changed on disk. Your unsaved edits are preserved.";
  return (
    <>
      <div
        role="alert"
        className="flex flex-none flex-wrap items-center gap-2 border-b bg-control-hover px-3 py-2"
      >
        <Text size="meta" wrap className="min-w-0 flex-1">
          {message}
        </Text>
        <div className="flex flex-wrap items-center gap-1">
          {blocked ? (
            <>
              <Button
                size="sm"
                variant="quiet"
                onClick={() => onAction("copy")}
              >
                {dirty ? "Copy my edits" : "Copy text"}
              </Button>
              <Button
                size="sm"
                disabled={busy}
                onClick={() => onAction("retry")}
              >
                Check again
              </Button>
            </>
          ) : (
            <>
              <Button
                size="sm"
                disabled={busy}
                onClick={() => onAction("compare")}
              >
                Compare
              </Button>
              <Button
                size="sm"
                variant="quiet"
                disabled={busy}
                onClick={() => onAction("reload")}
              >
                Reload from disk
              </Button>
              <Button
                size="sm"
                variant="quiet"
                disabled={busy}
                onClick={() => onAction("keep")}
              >
                Keep my edits
              </Button>
            </>
          )}
        </div>
      </div>
      {review && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open && !busy) onClose();
          }}
        >
          <DialogContent size="xl" layout="scroll">
            <DialogHeader>
              <DialogTitle>File changed on disk</DialogTitle>
              <DialogDescription>
                Compare the disk version with your edits. Keeping your edits
                leaves them unsaved until you choose Save.
              </DialogDescription>
            </DialogHeader>
            <DialogBody>
              {review.stale || blocked ? (
                <Text wrap role="status">
                  This comparison is out of date. Check the latest version
                  before deciding.
                </Text>
              ) : review.before === review.after ? (
                <Text wrap>
                  The text matches after normalizing line endings.
                </Text>
              ) : (
                <DiffView input={review} wrap />
              )}
            </DialogBody>
            <DialogFooter
              start={
                <Button variant="quiet" disabled={busy} onClick={onClose}>
                  Cancel
                </Button>
              }
            >
              {review.stale || blocked ? (
                <Button disabled={busy} onClick={() => onAction("compare")}>
                  Compare again
                </Button>
              ) : (
                <>
                  <Button disabled={busy} onClick={() => onAction("reload")}>
                    Reload from disk
                  </Button>
                  <Button disabled={busy} onClick={() => onAction("keep")}>
                    Keep my edits
                  </Button>
                  <Button
                    variant="danger"
                    disabled={busy}
                    onClick={() => onAction("overwrite")}
                  >
                    Overwrite disk
                  </Button>
                </>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

export function WorkspaceReloadedNotice({ onUndo }: { onUndo(): void }) {
  return (
    <div className="flex flex-none items-center gap-2 border-b px-3 py-1">
      <Text size="meta" role="status">
        Reloaded from disk.
      </Text>
      <Button size="sm" variant="quiet" onClick={onUndo}>
        Undo reload
      </Button>
    </div>
  );
}
