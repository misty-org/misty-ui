// Adapted from Orca's pull-request-page/files/line-comment.ts and DiffCommentDraftCard.tsx.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { useMemo, useRef, useState } from "react";
import type { SelectedLineRange } from "@pierre/diffs";
import { MessageSquarePlus, NotebookPen } from "lucide-react";
import { IconButton } from "../../controls/IconButton";
import { Button } from "../../controls/Button";
import { ChoiceGroup } from "../../controls/ChoiceGroup";
import { Input } from "../../controls/Input";
import { Textarea } from "../../controls/Textarea";
import { Field } from "../../controls/Field";
import { CodeBlock } from "../../display/CodeBlock";
import { Text } from "../../display/Text";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogFooter,
} from "../../overlays/Dialog";
import { reviewExcerpt, reviewLines } from "./pr-review-comment-lines";

export type PRLineDraft = {
  path: string;
  left: boolean;
  line: number;
  startLine?: number;
  body: string;
};

export type PRLineTarget = {
  path: string;
  patch: string;
  range?: SelectedLineRange;
  privateOnly?: boolean;
};

export function PRLineActions({
  path,
  patch,
  disabled,
  canKeep,
  onTarget,
}: {
  path: string;
  patch: string;
  disabled: boolean;
  canKeep: boolean;
  onTarget(target: PRLineTarget): void;
}) {
  return (
    <>
      {canKeep && (
        <IconButton
          disabled={disabled}
          label={"Add private note in " + path}
          onClick={() => onTarget({ path, patch, privateOnly: true })}
        >
          <NotebookPen />
        </IconButton>
      )}
      <IconButton
        disabled={disabled}
        label={"Comment on lines in " + path}
        onClick={() => onTarget({ path, patch })}
      >
        <MessageSquarePlus />
      </IconButton>
    </>
  );
}

export function PRLineComment({
  target,
  label,
  provider = "GitHub",
  onPost,
  onKeepPrivate,
  onClose,
}: {
  target: PRLineTarget;
  label: string;
  provider?: "GitHub" | "GitLab";
  onKeepPrivate?(draft: PRLineDraft): Promise<void>;
  onPost(draft: PRLineDraft): Promise<void>;
  onClose(): void;
}) {
  const { path, patch, range } = target;
  const leftLines = useMemo(() => reviewLines(patch, true), [patch]);
  const rightLines = useMemo(() => reviewLines(patch, false), [patch]);
  const [left, setLeft] = useState(
    range ? range.side === "deletions" : !rightLines.size,
  );
  // A selection can cross the previous and current versions. Their line
  // numbers belong to separate files and cannot form a GitHub range.
  const mixedSides = range?.endSide != null && range.endSide !== range.side;
  const needsLine = provider === "GitLab" && range && range.start !== range.end;
  const lines = left ? leftLines : rightLines;
  const [first, setFirst] = useState(() => {
    if (mixedSides || needsLine) return "";
    if (range) return String(Math.min(range.start, range.end));
    for (const [line, row] of lines) if (row.changed) return String(line);
    return String(lines.keys().next().value ?? "");
  });
  const [last, setLast] = useState(
    provider !== "GitLab" && range && !mixedSides && range.start !== range.end
      ? String(Math.max(range.start, range.end))
      : "",
  );
  const [body, setBody] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const writing = useRef(false);
  const startLine = Number(first);
  const line = Number(last || first);
  const excerpt = reviewExcerpt(lines, startLine, line);
  const submit = async (act: (draft: PRLineDraft) => Promise<void>) => {
    if (writing.current || !body.trim() || excerpt === undefined) return;
    writing.current = true;
    setPending(true);
    setError("");
    try {
      await act({
        path,
        left,
        body: body.trim(),
        line,
        startLine: startLine === line ? undefined : startLine,
      });
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      setPending(false);
      writing.current = false;
    }
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !writing.current) onClose();
      }}
    >
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>
            {target.privateOnly ? "Private note on " : "Comment on "}
            {label}
          </DialogTitle>
        </DialogHeader>
        <DialogBody className="grid min-w-0 gap-3">
          <Text size="control" weight="medium" wrap>
            {path}
          </Text>
          {leftLines.size > 0 && rightLines.size > 0 && (
            <ChoiceGroup<"old" | "new">
              label="Diff side"
              value={left ? "old" : "new"}
              options={[
                { value: "old", label: "Original" },
                { value: "new", label: "Modified" },
              ]}
              onChange={(side) => {
                if (writing.current) return;
                setLeft(side === "old");
                const next = side === "old" ? leftLines : rightLines;
                setFirst(String(next.keys().next().value ?? ""));
                setLast("");
              }}
            />
          )}
          <div className="grid min-w-0 grid-cols-2 gap-2">
            <Field label="Line">
              <Input
                aria-label="Line"
                type="number"
                min={1}
                value={first}
                disabled={pending}
                onChange={(e) => setFirst(e.target.value)}
              />
            </Field>
            {provider !== "GitLab" && (
              <Field label="Through line (optional)">
                <Input
                  aria-label="Through line (optional)"
                  type="number"
                  min={1}
                  value={last}
                  disabled={pending}
                  onChange={(e) => setLast(e.target.value)}
                />
              </Field>
            )}
          </div>
          {excerpt === undefined ? (
            <Text role="alert" tone="removed" size="meta" wrap>
              {mixedSides && !first
                ? "This selection crosses both versions. Choose a line on one side."
                : needsLine
                  ? "Choose a single line to comment on in GitLab."
                  : "Choose lines in a single visible change on this side."}
            </Text>
          ) : (
            <div className="misty-scrollbar-stable max-h-36 min-w-0 overflow-auto">
              <CodeBlock code={excerpt} wrap copy={false} />
            </div>
          )}
          {target.privateOnly && (
            <Text wrap size="meta" tone="muted">
              Only in this review. Adding a note leaves GitHub unchanged.
            </Text>
          )}
          <Field label={target.privateOnly ? "Note" : "Comment"}>
            <Textarea
              aria-label={target.privateOnly ? "Note" : "Comment"}
              rows={4}
              autoFocus
              disabled={pending}
              placeholder={
                target.privateOnly
                  ? "Add a private note"
                  : "Leave a review comment"
              }
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
          </Field>
          {error && (
            <Text role="alert" size="meta" tone="removed" wrap>
              {error}
            </Text>
          )}
        </DialogBody>
        <DialogFooter>
          <Button disabled={pending} variant="quiet" onClick={onClose}>
            Cancel
          </Button>
          {onKeepPrivate && (
            <Button
              disabled={pending || !body.trim() || excerpt === undefined}
              variant={target.privateOnly ? "primary" : "secondary"}
              onClick={() => void submit(onKeepPrivate)}
            >
              Keep private note
            </Button>
          )}
          {!target.privateOnly && (
            <Button
              disabled={pending || !body.trim() || excerpt === undefined}
              variant="primary"
              onClick={() => void submit(onPost)}
            >
              Post to {provider}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
