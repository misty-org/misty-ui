// T3 Code chatRouteCommands.ts and useThreadLifecycle.tsx at 3230a8a3.
// Copyright (c) 2026 T3 Tools Inc. MIT, see NOTICE.
import { useRef } from "react";
import { Button } from "../controls/Button";
import { Input } from "../controls/Input";
import { Textarea } from "../controls/Textarea";
import { Field } from "../controls/Field";
import { Text } from "../display/Text";
import { PaneLoading } from "../feedback/PaneLoading";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogFooter,
  DialogTitle,
} from "../overlays/Dialog";

export function PrivateThreadDialog({
  action,
  agent,
  engine,
  project,
  preview,
  text,
  busy,
  error,
  onChange,
  onAccept,
  onStop,
  onClose,
}: {
  action: "draft" | "suggest" | "rename";
  agent: string;
  engine: string;
  project: string;
  preview?: string;
  text: string;
  error?: string;
  busy: boolean;
  onChange(value: string): void;
  onAccept(): void;
  onStop?(): void;
  onClose(): void;
}) {
  const cancel = useRef<HTMLButtonElement>(null);
  const draft = action === "draft";
  const generate = action === "suggest";
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!busy && !open) onClose();
      }}
    >
      <DialogContent
        size={generate ? "lg" : "md"}
        layout="scroll"
        hideClose={busy}
        onOpenAutoFocus={(event) => {
          if (!draft) {
            event.preventDefault();
            cancel.current?.focus();
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && event.repeat) event.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>
            {draft
              ? "New local thread"
              : generate
                ? "Suggest a thread title"
                : "Review thread title"}
          </DialogTitle>
          <DialogDescription>
            {draft ? (
              <>
                Create an empty thread in {project} with {agent}. Select this
                computer for the private channel. Your text stays here until you
                send it.
              </>
            ) : generate ? (
              <>
                Use {engine} on this computer with {agent} in a new plan
                session. Your provider may receive the instructions and history
                shown below. You can edit the result before saving.
              </>
            ) : (
              <>
                Save this title to the private channel. The conversation stays
                unchanged.
              </>
            )}
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <div className="grid gap-3">
            {draft ? (
              <Field label="Unsent prompt">
                <Textarea
                  aria-label="Unsent prompt"
                  value={text}
                  onChange={(event) => onChange(event.target.value)}
                  rows={6}
                  disabled={busy}
                />
              </Field>
            ) : generate ? (
              <Text
                as="div"
                wrap
                className="max-h-72 select-text overflow-y-auto whitespace-pre-wrap [overflow-wrap:anywhere]"
              >
                {preview}
              </Text>
            ) : (
              <Field label="Thread title">
                <Input
                  aria-label="Thread title"
                  value={text}
                  onChange={(event) => onChange(event.target.value)}
                  maxLength={120}
                  disabled={busy}
                />
              </Field>
            )}
            {busy && (
              <PaneLoading
                inline
                label={
                  draft
                    ? "Preparing thread"
                    : generate
                      ? "Generating a title"
                      : "Saving title"
                }
              />
            )}
            {error && (
              <Text wrap role="alert" tone="danger" size="control">
                {error}
              </Text>
            )}
          </div>
        </DialogBody>
        <DialogFooter>
          {busy && onStop ? (
            <Button variant="secondary" onClick={onStop}>
              Stop
            </Button>
          ) : (
            <Button
              variant="quiet"
              ref={cancel}
              onClick={onClose}
              disabled={busy}
            >
              Cancel
            </Button>
          )}
          <Button
            variant="primary"
            onClick={onAccept}
            disabled={busy || (!generate && !text.trim())}
          >
            {draft ? "Place draft" : generate ? "Generate title" : "Save title"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
