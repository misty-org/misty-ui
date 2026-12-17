// Adapted from T3 Code useThreadActionMenu.ts and useThreadActions.ts,
// 3230a8a3. Copyright (c) 2026 T3 Tools Inc. MIT, see NOTICE.
import { useLayoutEffect, useRef, useState } from "react";
import { Button } from "../controls/Button";
import { Field } from "../controls/Field";
import { Input } from "../controls/Input";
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

export interface ThreadProjectReview {
  name: string;
  validName(value: string): boolean;
  create(name: string): Promise<void>;
}

export interface ThreadProjectDialogProps {
  read(signal: AbortSignal): Promise<{ promotion?: ThreadProjectReview }>;
  onCreated(): void;
  onClose(): void;
}

/** Confirm a Personal project by name without making a private folder a checkout. */
export function ThreadProjectDialog({
  read,
  onCreated,
  onClose,
}: ThreadProjectDialogProps) {
  const [review, setReview] = useState<ThreadProjectReview>();
  const [name, setName] = useState("");
  const [pending, setPending] = useState<"loading" | "saving" | undefined>(
    "loading",
  );
  const [error, setError] = useState("");
  const active = useRef<AbortController | null>(null);
  const lock = useRef(false);
  useLayoutEffect(() => {
    const request = new AbortController();
    active.current = request;
    lock.current = false;
    setPending("loading");
    setName("");
    setReview(undefined);
    setError("");
    void read(request.signal)
      .then(({ promotion }) => {
        if (request.signal.aborted) return;
        if (!promotion)
          setError(
            "Use an unassigned private thread in its original thread folder.",
          );
        else {
          setReview(promotion);
          setName(promotion.name);
        }
      })
      .catch(() => {
        if (!request.signal.aborted)
          setError(
            "Check this private thread and the selected computer, then reopen the dialog.",
          );
      })
      .finally(() => {
        if (!request.signal.aborted) setPending(undefined);
      });
    return () => request.abort();
  }, [read]);
  const valid = !!review && review.validName(name);
  const save = async () => {
    const request = active.current;
    if (!request || request.signal.aborted || !review || !valid || lock.current)
      return;
    lock.current = true;
    setPending("saving");
    try {
      await review.create(name);
      if (!request.signal.aborted) onCreated();
    } catch {
      if (request.signal.aborted) return;
      setReview(undefined);
      setError(
        "Couldn’t confirm project creation. Check Projects first. Only an idle thread with its own existing folder can become a project.",
      );
    } finally {
      if (!request.signal.aborted) setPending(undefined);
      if (active.current === request) lock.current = false;
    }
  };
  const close = () => {
    if (lock.current) return;
    active.current?.abort();
    onClose();
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent
        size="md"
        layout="scroll"
        hideClose={pending === "saving"}
        onKeyDown={(event) => {
          if (event.key === "Enter" && event.repeat) event.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Turn into project</DialogTitle>
          <DialogDescription>
            Create a Personal project linked to this thread. Misty saves the
            project name and link in your Personal Space. The thread keeps its
            folder, history and CLI session. Folder access and schedules stay
            unchanged.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <div className="grid min-w-0 gap-3">
            {review && (
              <>
                <Field label="Project name">
                  <Input
                    aria-label="Project name"
                    value={name}
                    onChange={(event) => setName(event.currentTarget.value)}
                    disabled={!!pending}
                  />
                </Field>
                {!valid && (
                  <Text wrap tone="muted">
                    Choose a name of up to 80 characters without paths, links or
                    credentials.
                  </Text>
                )}
              </>
            )}
            {pending && (
              <PaneLoading
                inline
                label={
                  pending === "loading" ? "Checking thread" : "Creating project"
                }
              />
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
            disabled={pending === "saving"}
            onClick={close}
          >
            Cancel
          </Button>
          <Button disabled={!valid || !!pending} onClick={() => void save()}>
            Create project
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
