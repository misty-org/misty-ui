// T3 Code QueuedRunsControl.tsx at 3230a8a3 (MIT © 2026 T3 Tools Inc.).
import { useRef } from "react";
import { Button } from "../controls/Button";
import { Text } from "../display/Text";
import { PaneLoading } from "../feedback/PaneLoading";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../overlays/Dialog";
export function QueuedSteeringDialog({
  prompt,
  pending,
  error,
  onClose,
  onSteer,
}: {
  prompt: string;
  pending: boolean;
  error?: string;
  onClose(): void;
  onSteer(): void;
}) {
  const cancel = useRef<HTMLButtonElement>(null);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <DialogContent
        size="md"
        layout="scroll"
        hideClose={pending}
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          cancel.current?.focus();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && e.repeat) e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Steer the current reply?</DialogTitle>
          <DialogDescription>
            Move this prompt out of the queue into a private comment, then send
            it to the active CLI on this computer. The comment stays available
            even if the CLI cannot steer.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <div className="grid gap-3">
            <Text
              as="div"
              wrap
              className="max-h-60 select-text overflow-auto whitespace-pre-wrap [overflow-wrap:anywhere]"
            >
              {prompt}
            </Text>
            {pending && (
              <PaneLoading inline label="Checking the active reply" />
            )}
            {error && (
              <Text role="alert" tone="danger" wrap>
                {error}
              </Text>
            )}
          </div>
        </DialogBody>
        <DialogFooter>
          <Button
            variant="secondary"
            ref={cancel}
            disabled={pending}
            onClick={onClose}
          >
            {error ? "Close" : "Cancel"}
          </Button>
          {!error && (
            <Button variant="primary" disabled={pending} onClick={onSteer}>
              Steer now
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
