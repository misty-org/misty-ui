// T3 Code useComposerSend.ts and ChatView.tsx, 3230a8a3 (MIT © 2026 T3 Tools Inc.).
// Misty confirms the private send and its destination before dispatch.
import { type ReactNode, useRef } from "react";
import { Button } from "../controls/Button";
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

interface Confirmation {
  busy: boolean;
  onConfirm(): void;
  onClose(): void;
}

function Review({
  title,
  description,
  children,
  confirm,
  busy,
  onClose,
  onConfirm,
}: Confirmation & {
  title: string;
  description: ReactNode;
  children: ReactNode;
  confirm: string;
}) {
  const cancel = useRef<HTMLButtonElement>(null);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent
        size="sm"
        layout="scroll"
        hideClose={busy}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          cancel.current?.focus();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && event.repeat) event.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogBody>{children}</DialogBody>
        <DialogFooter>
          <Button
            ref={cancel}
            variant="quiet"
            disabled={busy}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button variant="primary" disabled={busy} onClick={onConfirm}>
            {confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ComposerAdvanceDialog({
  first,
  destination,
  agent,
  engine,
  mode,
  prompt,
  ...review
}: Confirmation & {
  first: boolean;
  destination?: string;
  agent: string;
  engine: string;
  mode: string;
  prompt: string;
}) {
  const title = first
    ? "Start in background"
    : destination
      ? "Send and go to next thread"
      : "Send and start a new thread";
  return (
    <Review
      {...review}
      title={title}
      description={
        <>
          Send to {agent} in this private channel. {engine} will use this
          computer and the current folder permissions in {mode} mode. The
          message syncs to this thread. Your provider may receive the prompt and
          code.
        </>
      }
      confirm={destination ? "Send and switch" : "Send and create thread"}
    >
      <div className="grid gap-3">
        <Text
          as="div"
          wrap
          className="max-h-44 select-text overflow-y-auto whitespace-pre-wrap [overflow-wrap:anywhere]"
        >
          {prompt}
        </Text>
        <Text wrap size="control">
          {destination
            ? `Then open “${destination}”. Its draft will stay untouched.`
            : "Then create and open an empty private thread with this agent."}
        </Text>
      </div>
    </Review>
  );
}

export function ComposerDeviceDialog({
  from,
  to,
  engine,
  ...review
}: Confirmation & { from: string; to: string; engine: string }) {
  return (
    <Review
      {...review}
      title="Change device for this channel?"
      description={
        <>
          Switch from <bdi>{from}</bdi> to <bdi>{to}</bdi> for future messages
          in this private channel. {engine} may use files on that computer when
          you send.
        </>
      }
      confirm="Choose device"
    >
      <Text wrap size="control">
        This choice applies to every thread here. It leaves your draft unsent,
        keeps the channel default and grants no new permissions.
      </Text>
    </Review>
  );
}
