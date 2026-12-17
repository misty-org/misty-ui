import { useRef, type ReactNode } from "react";
import { LockKeyhole } from "lucide-react";
import { Button } from "../controls/Button";
import { CopyButton } from "../controls/CopyButton";
import { Text } from "../display/Text";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../overlays/Dialog";

/** A wrapping explanation for the adjacent Add menu actions. */
export function ComposerMenuNote(props: { id: string; children: ReactNode }) {
  return (
    <Text
      id={props.id}
      role="note"
      wrap
      size="caption"
      tone="muted"
      className="m-0 w-60 max-w-full px-2 py-1.5"
    >
      {props.children}
    </Text>
  );
}

/** Includes the delivery boundary even in a narrow split or side chat. */
export function ComposerFileNotice(props: { children: ReactNode }) {
  return (
    <div role="status" className="flex min-w-0 items-start gap-2 px-2 py-1.5">
      <LockKeyhole aria-hidden className="size-4 shrink-0 text-cream-muted" />
      <Text wrap size="caption" tone="muted" className="m-0 min-w-0">
        {props.children}
      </Text>
    </div>
  );
}

/** Confirms a separate, unsynced file turn and keeps its output open for review and copying. */
export function ComposerFileReview(props: {
  title: string;
  description: string;
  prompt: string;
  attachments: ReactNode;
  children?: ReactNode;
  phase?: "preparing" | "running" | "stopped" | "failed" | "completed";
  stopping?: boolean;
  error?: string;
  answer?: string;
  canRun: boolean;
  onRun: () => void;
  onStop: () => void;
  onClose: () => void;
  onClear: () => void;
}) {
  const cancel = useRef<HTMLButtonElement>(null);
  const live = props.phase === "running" || props.phase === "preparing";
  const done = props.phase === "completed";
  const status = props.stopping
    ? "Stopping"
    : props.phase === "preparing"
      ? "Preparing files"
      : props.phase === "running"
        ? "Running on this Mac"
        : done
          ? "Copy the result before closing this window."
          : props.phase === "stopped"
            ? "Stopped. Your draft is unchanged."
            : props.phase === "failed"
              ? "The run failed. Your draft is unchanged."
              : "";
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !live) props.onClose();
      }}
    >
      <DialogContent
        size="lg"
        layout="scroll"
        hideClose={live}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          cancel.current?.focus();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && event.repeat) event.preventDefault();
        }}
        onPointerDownOutside={(event) => {
          if (live || done) event.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>{props.title}</DialogTitle>
          <DialogDescription>{props.description}</DialogDescription>
        </DialogHeader>
        <DialogBody className="grid content-start gap-3">
          {props.attachments}
          <Text as="p" wrap className="whitespace-pre-wrap">
            {props.prompt}
          </Text>
          {props.children}
          {status && (
            <Text role="status" as="p" size="meta" tone="muted" wrap>
              {status}
            </Text>
          )}
          {props.error && (
            <Text role="alert" as="p" tone="danger" wrap>
              {props.error}
            </Text>
          )}
        </DialogBody>
        <DialogFooter>
          {props.answer && (
            <CopyButton label="Copy result" value={props.answer} />
          )}
          {live ? (
            <Button size="lg" disabled={props.stopping} onClick={props.onStop}>
              Stop
            </Button>
          ) : (
            <>
              <Button
                size="lg"
                ref={cancel}
                variant="quiet"
                onClick={props.onClose}
              >
                {done ? "Keep draft" : "Back to draft"}
              </Button>
              {done ? (
                <Button size="lg" variant="primary" onClick={props.onClear}>
                  Clear draft
                </Button>
              ) : (
                !props.phase && (
                  <Button
                    size="lg"
                    variant="primary"
                    disabled={!props.canRun}
                    onClick={props.onRun}
                  >
                    Run on this Mac
                  </Button>
                )
              )}
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
