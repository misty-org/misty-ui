// Orca terminal-workspace-editor-shortcuts.ts, MIT © 2026 Lovecast Inc.
import type { Ref } from "react";
import { FileDiff } from "lucide-react";
import { IconButton } from "../../controls/IconButton";
import { Text } from "../../display/Text";
import { PaneLoading } from "../../feedback/PaneLoading";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../../overlays/Dialog";
import { DiffView } from "../../patterns/DiffView";

export function WorkspaceGitChanges({
  anchorRef,
  path,
  dirty,
  status,
  onToggle,
  onClose,
  onKey,
  shortcut,
}: {
  anchorRef: Ref<HTMLButtonElement>;
  path: string;
  dirty: boolean;
  status?: { pending: true } | { error: true } | { patch: string };
  onToggle(): void;
  onClose(): void;
  onKey(event: KeyboardEvent): void;
  shortcut?: string;
}) {
  return (
    <>
      <IconButton
        ref={anchorRef}
        label="Show Git changes"
        shortcut={shortcut}
        onClick={onToggle}
      >
        <FileDiff />
      </IconButton>
      {status && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) onClose();
          }}
        >
          <DialogContent
            size="xl"
            layout="scroll"
            onKeyDownCapture={(event) => onKey(event.nativeEvent)}
          >
            <DialogHeader>
              <DialogTitle>Saved changes in {path}</DialogTitle>
            </DialogHeader>
            <DialogBody>
              {dirty && (
                <Text wrap tone="muted">
                  This comparison uses the saved file. Unsaved edits remain in
                  the editor.
                </Text>
              )}
              {"pending" in status ? (
                <PaneLoading inline label="Compare with Git" />
              ) : "error" in status ? (
                <Text wrap>
                  Couldn’t compare this file. Reopen it in the linked checkout
                  and try again.
                </Text>
              ) : status.patch ? (
                <DiffView input={{ patch: status.patch, path }} wrap />
              ) : (
                <Text wrap>Git reported no saved changes for this file.</Text>
              )}
            </DialogBody>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
