// Adapted from Orca's conversation-tab-description, gh-edit-section-status-popover,
// gh-edit-close-as-duplicate and github-item-dialog-issue-header (MIT © 2026 Lovecast Inc.).
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "../../controls/Button";
import { ChoiceGroup } from "../../controls/ChoiceGroup";
import { Field, FieldError } from "../../controls/Field";
import { Input } from "../../controls/Input";
import { Textarea } from "../../controls/Textarea";
import { Text } from "../../display/Text";
import { PaneLoading } from "../../feedback/PaneLoading";
import { notify } from "../../feedback/Notices";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../overlays/Dialog";
import type { ItemFieldSource } from "./GitHubItemFields";
import {
  duplicateIssue,
  itemEdits,
  validateItemText,
  validateGitLabEdits,
  type GitHubCloseReason,
  type GitHubItemDetails,
  type GitHubItemOperation,
  type ItemEdit,
} from "./github_item_edits";

interface Props {
  source: ItemFieldSource;
  status: boolean;
  trigger?: HTMLButtonElement;
  onClose(): void;
  onRefresh(): void;
}

function Comparison({
  label,
  before,
  after,
}: {
  label: string;
  before: string;
  after: string;
}) {
  return (
    <div className="grid min-w-0 gap-2 sm:grid-cols-2">
      {[before, after].map((text, index) => (
        <div key={index} className="flex min-w-0 flex-col gap-1">
          <Text weight="medium" size="meta" tone="muted">
            {index === 0 ? "Current " : "New "}
            {label}
          </Text>
          <Text as="div" wrap className="select-text whitespace-pre-wrap">
            {text || "(empty)"}
          </Text>
        </div>
      ))}
    </div>
  );
}
function TextReview({ old, edit }: { old: GitHubItemDetails; edit: ItemEdit }) {
  return (
    <>
      {edit.title !== undefined && (
        <Comparison label="title" before={old.title} after={edit.title} />
      )}
      {edit.body !== undefined && (
        <Comparison label="description" before={old.body} after={edit.body} />
      )}
    </>
  );
}

export function GitHubItemEditor({
  source,
  status,
  trigger,
  onClose,
  onRefresh,
}: Props) {
  const alive = useRef(false);
  const pending = useRef(false);
  const writing = useRef(false);
  const [base, setBase] = useState<GitHubItemDetails>();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [reason, setReason] = useState<GitHubCloseReason>("completed");
  const [duplicate, setDuplicate] = useState("");
  const [other, setOther] = useState<GitHubItemDetails>();
  const [operation, select] = useState<GitHubItemOperation>();
  const [busy, setBusy] = useState(true);
  const [reload, setReload] = useState(false);
  const [discard, setDiscard] = useState(false);
  const [error, setError] = useState("");
  const current = () => alive.current && source.current();
  const edit = base ? itemEdits(base, title, body) : undefined;
  const dirty =
    !status && !!edit && (edit.title !== undefined || edit.body !== undefined);
  const close = () => {
    if (writing.current) return;
    if (dirty) setDiscard(true);
    else onClose();
  };
  const read = async () => {
    if (pending.current || !current()) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const fresh = await source.details();
      if (!current()) return;
      setBase(fresh);
      // Keep edits after stale or ambiguous writes. Untouched fields must
      // follow current GitHub text instead of overwriting someone else's work.
      if (edit?.title === undefined) setTitle(fresh.title);
      if (edit?.body === undefined) setBody(fresh.body);
      setReload(false);
      setOther(undefined);
      select(undefined);
    } catch {
      if (current()) {
        setReload(true);
        setError(
          "Couldn’t verify this item. Check your " +
            source.provider +
            " access and refresh.",
        );
      }
    } finally {
      pending.current = false;
      if (current()) setBusy(false);
    }
  };
  const initial = useRef(read);
  useLayoutEffect(() => {
    alive.current = true;
    const detach = source.onInvalidate(() => {
      alive.current = false;
      onClose();
    });
    return () => {
      alive.current = false;
      detach();
    };
  }, [source, onClose]);
  useEffect(() => {
    void initial.current();
  }, []);

  const lab = source.provider === "GitLab";
  const reopen = status && source.state === "closed";
  const review = async () => {
    if (!base || pending.current || reload || !current()) return;
    setError("");
    if (!status && edit) {
      const validation =
        validateItemText(edit) ??
        (lab
          ? validateGitLabEdits(edit, base.title, source.kind === "pr")
          : undefined);
      if (validation) setError(validation);
      else if (dirty) select(edit);
      return;
    }
    if (reopen) {
      select({ action: "reopen" });
      return;
    }
    if (lab) {
      select({ action: "closeIssue" });
      return;
    }
    if (reason !== "duplicate") {
      select({ action: "close", reason });
      return;
    }
    const parsed = duplicateIssue(duplicate, base.number);
    if (parsed.number === undefined) {
      setError(parsed.error);
      return;
    }
    pending.current = true;
    setBusy(true);
    try {
      const target = await source.details(parsed.number);
      if (!current()) return;
      if (
        base.viewer.id !== target.viewer.id ||
        base.viewer.name !== target.viewer.name
      ) {
        setReload(true);
        setError("Your GitHub account changed. Refresh before continuing.");
        return;
      }
      setOther(target);
      select({
        action: "duplicate",
        number: target.number,
        revision: target.revision,
      });
    } catch {
      if (current()) setError("Couldn’t verify that issue in this repository.");
    } finally {
      pending.current = false;
      if (current()) setBusy(false);
    }
  };
  const confirm = async () => {
    if (!operation || !base || reload || pending.current || !current()) return;
    pending.current = true;
    writing.current = true;
    setBusy(true);
    try {
      await source.update({
        operation,
        revision: base.revision,
        viewer: base.viewer,
      });
      if (!current()) return;
      notify({ message: "Updated " + source.item + "." });
      onClose();
      onRefresh();
    } catch {
      if (current()) {
        // A failed acknowledgement can follow a successful write.
        setReload(true);
        select(undefined);
        setError(
          "Couldn’t confirm this change. Refresh to check " +
            source.provider +
            " before trying again.",
        );
      }
    } finally {
      pending.current = false;
      writing.current = false;
      if (current()) setBusy(false);
    }
  };
  const action = reopen
    ? "Reopen issue"
    : status
      ? "Close issue"
      : "Save changes";
  const heading = discard
    ? "Discard changes?"
    : operation
      ? "Review changes"
      : status
        ? action
        : source.kind === "pr"
          ? lab
            ? "Edit merge request"
            : "Edit pull request"
          : "Edit issue";
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent
        size="lg"
        layout="scroll"
        onCloseAutoFocus={(event) => {
          if (trigger?.isConnected && source.current()) {
            event.preventDefault();
            trigger.focus();
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>{heading}</DialogTitle>
          <DialogDescription>
            {source.item}
            {base ? " · Signed in as @" + base.viewer.name : ""}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="flex min-w-0 flex-col gap-3">
          {discard ? (
            <Text wrap>
              Your unsaved title and description edits will be lost.
            </Text>
          ) : (
            <>
              {error && <FieldError message={error} />}
              {busy && (
                <PaneLoading
                  inline
                  label={
                    writing.current
                      ? "Saving on " + source.provider
                      : "Reading " + source.provider + " item"
                  }
                />
              )}
              {base &&
                (operation ? (
                  <>
                    {operation.action === "edit" ? (
                      <TextReview old={base} edit={operation} />
                    ) : (
                      <Text wrap>
                        {" "}
                        {operation.action === "reopen" ? "Reopen" : "Close"} #
                        {base.number} “{base.title}”
                        {operation.action === "close" &&
                          (operation.reason === "completed"
                            ? " as completed"
                            : " as not planned")}
                        {operation.action === "duplicate" &&
                          other &&
                          " as a duplicate of #" +
                            other.number +
                            " “" +
                            other.title +
                            "”"}
                        ?
                      </Text>
                    )}
                    <Text size="meta" tone="muted" wrap>
                      {operation.action === "duplicate"
                        ? "GitHub may post a duplicate reference and notify participants."
                        : "This updates the shared item on " +
                          source.provider +
                          "."}
                    </Text>
                  </>
                ) : !status ? (
                  <>
                    <Field label="Title">
                      <Input
                        autoFocus
                        disabled={busy}
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                      />
                    </Field>
                    <Field label="Description">
                      <Textarea
                        rows={8}
                        disabled={busy}
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                      />
                    </Field>
                  </>
                ) : (
                  <>
                    <Text wrap weight="medium">
                      {base.title}
                    </Text>
                    {reopen ? (
                      <Text wrap>
                        Move this issue back to Open on {source.provider}.
                      </Text>
                    ) : lab ? (
                      <Text wrap>Close this issue on GitLab.</Text>
                    ) : (
                      <>
                        <ChoiceGroup<GitHubCloseReason>
                          label="Close reason"
                          value={reason}
                          onChange={(next) => {
                            setError("");
                            setReason(next);
                          }}
                          options={[
                            { value: "completed", label: "Completed" },
                            { value: "not_planned", label: "Not planned" },
                            { value: "duplicate", label: "Duplicate" },
                          ]}
                          disabled={busy || reload}
                        />
                        {reason === "duplicate" && (
                          <Field label="Original issue number">
                            <Input
                              autoFocus
                              placeholder="#123"
                              disabled={busy || reload}
                              value={duplicate}
                              onChange={(e) => setDuplicate(e.target.value)}
                            />
                          </Field>
                        )}
                      </>
                    )}
                  </>
                ))}
            </>
          )}
        </DialogBody>
        <DialogFooter>
          {discard ? (
            <>
              <Button autoFocus onClick={() => setDiscard(false)}>
                Keep editing
              </Button>
              <Button variant="danger" onClick={onClose}>
                Discard changes
              </Button>
            </>
          ) : (
            <>
              <Button
                key={operation ? "back" : "cancel"}
                autoFocus={!!operation}
                variant="quiet"
                disabled={!!operation && busy}
                onClick={() => (operation ? select(undefined) : close())}
              >
                {operation ? "Back" : "Cancel"}
              </Button>
              {reload ? (
                <Button disabled={busy} onClick={() => void read()}>
                  Refresh
                </Button>
              ) : operation ? (
                <Button
                  disabled={busy}
                  variant={status && !reopen ? "danger" : "primary"}
                  onClick={() => void confirm()}
                >
                  {action}
                </Button>
              ) : (
                <Button
                  disabled={busy || !base || (!status && !dirty)}
                  onClick={() => void review()}
                >
                  Review changes
                </Button>
              )}
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
