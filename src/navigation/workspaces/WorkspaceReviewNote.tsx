// Adapted from Orca editor/markdown-preview/review/MarkdownPreviewAnnotationComposer
// and review-note-delivery/NotesSendMenu. MIT, Copyright (c) 2026 Lovecast Inc.
import type { Ref } from "react";
import { Button } from "../../controls/Button";
import { Checkbox } from "../../controls/Checkbox";
import { Field, FieldError } from "../../controls/Field";
import { Textarea } from "../../controls/Textarea";
import { Text } from "../../display/Text";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../overlays/Dialog";

export interface WorkspaceReviewNoteProps {
  scopeRef?: Ref<HTMLDivElement>;
  path: string;
  lines: string;
  note: string;
  excerpt?: "selection" | "line";
  include: boolean;
  preview: string;
  error?: string;
  busy: boolean;
  disabled: boolean;
  onChange(note: string): void;
  onInclude(include: boolean): void;
  onClose(): void;
  onSave(): void;
}

export function WorkspaceReviewNote({
  scopeRef,
  path,
  lines,
  note,
  excerpt,
  include,
  preview,
  error,
  busy,
  disabled,
  onChange,
  onInclude,
  onClose,
  onSave,
}: WorkspaceReviewNoteProps) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent
        ref={scopeRef}
        data-private-editor=""
        size="lg"
        layout="scroll"
        onInteractOutside={(event) => {
          if (note.trim()) event.preventDefault();
        }}
        onKeyDown={(event) => {
          if (
            event.metaKey ||
            event.ctrlKey ||
            event.altKey ||
            /^F\d+$/.test(event.key)
          ) {
            event.stopPropagation();
            if (
              (event.metaKey || event.ctrlKey) &&
              event.key.toLowerCase() === "s"
            )
              event.preventDefault();
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>Add review note</DialogTitle>
          <DialogDescription>
            Save a private agent draft on this device. You can edit it before
            choosing an agent. Nothing is sent.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <div className="grid min-w-0 gap-3">
            <div className="flex min-w-0 items-center justify-between gap-3">
              <Text
                size="meta"
                weight="medium"
                className="min-w-0"
                title={path}
              >
                {path}
              </Text>
              <Text size="meta" tone="muted" className="shrink-0">
                {lines}
              </Text>
            </div>
            <Field label="Review note">
              <Textarea
                autoFocus
                value={note}
                placeholder="What should the agent review?"
                className="max-h-48"
                disabled={busy}
                onChange={(event) => onChange(event.currentTarget.value)}
              />
            </Field>
            {excerpt && (
              <Field
                layout="inline"
                label={
                  excerpt === "selection"
                    ? "Include selected text"
                    : "Include line text"
                }
              >
                <Checkbox
                  checked={include}
                  disabled={busy}
                  onCheckedChange={(checked) => onInclude(checked === true)}
                />
              </Field>
            )}
            <Field label="Draft preview">
              <Textarea
                readOnly
                value={preview}
                variant="code"
                className="max-h-48 whitespace-pre-wrap wrap-anywhere"
              />
            </Field>
            <FieldError message={error} />
          </div>
        </DialogBody>
        <DialogFooter
          start={
            <Button variant="quiet" disabled={busy} onClick={onClose}>
              Cancel
            </Button>
          }
        >
          <Button disabled={busy || disabled || !note.trim()} onClick={onSave}>
            Create private draft
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
