// Adapted from Orca slug-dialog/Comments and T3 PullRequestReviewAnnotation.
// MIT © 2026 Lovecast Inc. and T3 Tools Inc.
import { useRef, useState } from "react";
import { Button } from "../../controls/Button";
import { Textarea } from "../../controls/Textarea";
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

type Base = { commentId: string; revision: string };
export type GithubCommentEdit = Base & { kind: "edit"; body: string };
export type GithubCommentChange =
  GithubCommentEdit | (Base & { kind: "delete" });

export function GithubCommentEditor(
  props: Base & {
    viewer: string;
    body: string;
    busy?: boolean;
    onEdit?: (action: GithubCommentEdit) => Promise<boolean>;
    onDelete?: (action: Base & { kind: "delete" }) => Promise<boolean>;
  },
) {
  const [choice, choose] = useState<"edit" | "delete">();
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const sending = useRef(false);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const { commentId, revision, viewer, body, busy, onEdit, onDelete } = props;
  if (!onEdit && !onDelete) return null;
  const editing = choice === "edit";
  const pending = saving || !!busy;
  const valid =
    !!text.trim() &&
    text.trim() !== body.trim() &&
    new TextEncoder().encode(text.trim()).length <= 65536;
  const close = () => {
    setUnconfirmed(false);
    choose(undefined);
    setText("");
  };
  const commit = async () => {
    if (
      sending.current ||
      pending ||
      unconfirmed ||
      !choice ||
      (editing && !valid)
    )
      return;
    sending.current = true;
    setSaving(true);
    try {
      const ok = editing
        ? await onEdit?.({
            kind: "edit",
            commentId,
            revision,
            body: text.trim(),
          })
        : await onDelete?.({ kind: "delete", commentId, revision });
      if (ok) close();
      else setUnconfirmed(true);
    } catch {
      setUnconfirmed(true);
    } finally {
      sending.current = false;
      setSaving(false);
    }
  };
  return (
    <div className="flex items-center gap-1">
      {onEdit && (
        <Button
          variant="quiet"
          size="sm"
          disabled={pending}
          onClick={() => {
            setText(body);
            choose("edit");
          }}
        >
          Edit comment
        </Button>
      )}
      {onDelete && (
        <Button
          variant="quiet"
          size="sm"
          disabled={pending}
          onClick={() => choose("delete")}
        >
          Delete comment
        </Button>
      )}
      <Dialog
        open={!!choice}
        onOpenChange={(next) => {
          if (!next && !pending) close();
        }}
      >
        <DialogContent size={editing ? "md" : "sm"} layout="scroll">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit GitHub comment" : "Delete GitHub comment?"}
            </DialogTitle>
            <DialogDescription>
              {editing
                ? "Save your changes as @" + viewer + "."
                : "This will permanently delete your comment as @" +
                  viewer +
                  "."}
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            {editing ? (
              <Textarea
                aria-label="Comment body"
                rows={6}
                value={text}
                maxLength={65536}
                disabled={pending}
                onChange={(e) => setText(e.target.value)}
              />
            ) : (
              <Text as="div" size="meta" wrap className="whitespace-pre-wrap">
                {body}
              </Text>
            )}
            {unconfirmed && (
              <Text size="control" tone="danger" wrap role="alert">
                Couldn’t confirm this change.{" "}
                {editing && "Copy your draft before closing. "}Refresh the
                discussion to check GitHub before trying again.
              </Text>
            )}
          </DialogBody>
          <DialogFooter>
            <Button variant="quiet" disabled={pending} onClick={close}>
              Cancel
            </Button>
            <Button
              variant={editing ? "primary" : "danger"}
              disabled={pending || unconfirmed || (editing && !valid)}
              onClick={() => void commit()}
            >
              {editing ? "Save on GitHub" : "Delete on GitHub"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
