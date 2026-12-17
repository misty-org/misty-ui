// Orca editor/commands/editor-shortcuts.ts next/previous change interaction.
// MIT, Copyright (c) 2026 Lovecast Inc. See NOTICE.
import { ArrowDown, ArrowUp, Undo2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { Text } from "../../display/Text";
import {
  Dialog,
  DialogContent,
  DialogBody,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../../overlays/Dialog";
import { DiffView } from "../../patterns/DiffView";
import {
  workspaceChanges,
  initialChange,
  type WorkspaceChange,
} from "./workspace_change";

export interface WorkspaceChangeSnapshot {
  path: string;
  before: string;
  after: string;
  line: number;
  direction: "previous" | "next";
}

export function WorkspaceEditorChanges({
  snapshot,
  stale,
  onClose,
  onJump,
  onRevert,
}: {
  snapshot: WorkspaceChangeSnapshot;
  stale: boolean;
  onClose(): void;
  onJump(line: number): void;
  onRevert(change: WorkspaceChange): void;
}) {
  const changes = useMemo(
    () => workspaceChanges(snapshot.path, snapshot.before, snapshot.after),
    [snapshot],
  );
  const [index, setIndex] = useState(() =>
    initialChange(changes, snapshot.line, snapshot.direction),
  );
  const current = changes[index];
  const step = (by: number) =>
    setIndex((i) => (i + changes.length + by) % changes.length);
  const notes = useMemo(
    () =>
      current
        ? [
            {
              at: current.marker,
              content: (
                <div
                  key={index}
                  ref={(element) =>
                    element?.scrollIntoView?.({ block: "center" })
                  }
                >
                  <Text size="meta" weight="medium">
                    Change {index + 1}
                  </Text>
                </div>
              ),
            },
          ]
        : [],
    [index, current],
  );
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        size="xl"
        layout="scroll"
        onKeyDownCapture={(event) => {
          if (
            !current ||
            event.key !== "F7" ||
            event.defaultPrevented ||
            event.nativeEvent.isComposing ||
            event.ctrlKey ||
            event.metaKey ||
            event.altKey
          )
            return;
          event.preventDefault();
          event.stopPropagation();
          if (!event.repeat) step(event.shiftKey ? -1 : 1);
        }}
      >
        <DialogHeader>
          <DialogTitle>Unsaved changes in {snapshot.path}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          {current ? (
            <DiffView input={snapshot} header={false} lineNotes={notes} wrap />
          ) : (
            <Text wrap>No unsaved changes.</Text>
          )}
        </DialogBody>
        <DialogFooter
          start={
            current && (
              <div className="flex items-center gap-1">
                <IconButton
                  label="Previous change"
                  disabled={changes.length < 2}
                  onClick={() => step(-1)}
                >
                  <ArrowUp />
                </IconButton>
                <Text size="meta" role="status">
                  {index + 1} of {changes.length}
                </Text>
                <IconButton
                  label="Next change"
                  disabled={changes.length < 2}
                  onClick={() => step(1)}
                >
                  <ArrowDown />
                </IconButton>
              </div>
            )
          }
        >
          {stale ? (
            <Text wrap tone="muted">
              This file changed. Reopen the review to see the latest edits.
            </Text>
          ) : (
            current && (
              <>
                <Button
                  icon={Undo2}
                  variant="quiet"
                  onClick={() => onRevert(current)}
                >
                  Revert change
                </Button>
                <Button onClick={() => onJump(current.line)}>Go to edit</Button>
              </>
            )
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
