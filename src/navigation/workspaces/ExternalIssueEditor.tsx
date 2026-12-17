// Orca 298e0587 Linear and Jira issue create/edit actions. MIT © 2026
// Lovecast Inc. See NOTICE. Preparing an editor never modifies an issue.
import { useEffect, useRef, useState } from "react";
import { Button } from "../../controls/Button";
import { Field, FieldError } from "../../controls/Field";
import { Input } from "../../controls/Input";
import { Textarea } from "../../controls/Textarea";
import { OptionSelect } from "../../controls/OptionSelect";
import { Text } from "../../display/Text";
import { PaneLoading } from "../../feedback/PaneLoading";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../overlays/Dialog";

export type ExternalIssueTarget =
  { kind: "create"; key: string } | { kind: "edit"; key: string; id: string };
export type ExternalIssueSnapshot = {
  viewer: string;
  project: string;
  title: string;
  description: string | null;
  priority: number | null;
  types: { id: string; name: string }[];
  workflow?: {
    id: string;
    name: string;
    options: { id: string; name: string; toId: string; to: string }[];
  } | null;
  revision: string;
  ticket: string;
};
export type ExternalIssueChange = Pick<
  ExternalIssueSnapshot,
  "revision" | "ticket" | "title" | "description" | "priority"
> & {
  target: ExternalIssueTarget;
  issueType: string | null;
  transitionId?: string;
};
export interface ExternalIssueActions {
  prepare(target: ExternalIssueTarget): Promise<ExternalIssueSnapshot>;
  save(change: ExternalIssueChange): Promise<string>;
}
const priorities = ["No priority", "Urgent", "High", "Medium", "Low"];

export function ExternalIssueEditor({
  provider,
  site,
  initial,
  actions,
  onClose,
  onSuccess,
}: {
  provider: "linear" | "jira";
  site?: string;
  initial: ExternalIssueTarget;
  actions: ExternalIssueActions;
  onClose(): void;
  onSuccess(key: string): void;
}) {
  const linear = provider === "linear";
  const brand = linear ? "Linear" : "Jira";
  const creating = initial.kind === "create";
  const [key, setKey] = useState(initial.key);
  const [editor, setEditor] = useState<ExternalIssueSnapshot>();
  const [draft, setDraft] = useState<ExternalIssueChange>();
  const [review, setReview] = useState(false);
  const [spent, setSpent] = useState(false);
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState<string>();
  const request = useRef<symbol | undefined>(undefined);
  const initialRead = useRef(actions.prepare);
  async function prepare(target: ExternalIssueTarget) {
    if (request.current) return;
    const id = Symbol();
    request.current = id;
    setError(undefined);
    setBusy("Checking " + brand);
    try {
      const source = await initialRead.current(target);
      if (request.current !== id) return;
      setEditor(source);
      const { ticket, revision, title, description, priority } = source;
      setDraft({
        target,
        ticket,
        revision,
        title,
        description,
        priority,
        issueType: source.types.length === 1 ? source.types[0].id : null,
      });
    } catch {
      if (request.current === id)
        setError(
          "Couldn’t read this " +
            (creating ? (linear ? "team" : "project") : "issue") +
            ". Check the key and your tracker permissions.",
        );
    } finally {
      if (request.current === id) {
        request.current = undefined;
        setBusy(undefined);
      }
    }
  }
  useEffect(() => {
    if (initial.kind === "edit") void prepare(initial);
    return () => {
      request.current = undefined;
    };
  }, [initial]);
  const change = (values: Partial<ExternalIssueChange>) =>
    setDraft((previous) => previous && { ...previous, ...values });
  const validKey = /^(?=[A-Z0-9_]*[A-Z])[A-Z0-9][A-Z0-9_]{0,63}$/.test(
    key.trim().toUpperCase(),
  );
  const workflow = !creating ? editor?.workflow : undefined;
  const transition = workflow?.options.find(
    (row) => row.id === draft?.transitionId,
  );
  const title =
    draft?.title === editor?.title ? draft?.title : draft?.title.trim();
  const fieldsChanged =
    editor &&
    draft &&
    (editor.title !== title ||
      editor.description !== draft.description ||
      editor.priority !== draft.priority);
  const jiraMove = !linear && !!transition;
  const oversized =
    new TextEncoder().encode(draft?.description || "").length > 32000;
  const valid = !!(
    !oversized &&
    (fieldsChanged || transition) &&
    (!draft?.transitionId || transition) &&
    !(fieldsChanged && jiraMove) &&
    draft?.title.trim() &&
    (!editor?.types.length || draft.issueType)
  );
  const selectedType = editor?.types.find((row) => row.id === draft?.issueType);
  async function commit() {
    if (!draft || !editor || !valid || !review || spent || request.current)
      return;
    const id = Symbol();
    request.current = id;
    setBusy("Saving to " + brand);
    setSpent(true);
    setError(undefined);
    try {
      const confirmed = await actions.save({
        ...draft,
        title: title ?? draft.title.trim(),
      });
      if (request.current === id) onSuccess(confirmed);
    } catch {
      if (request.current === id) {
        setReview(false);
        setError(
          "Couldn’t verify the change. Your draft is still here. Check " +
            brand +
            " before reopening the editor to avoid a duplicate.",
        );
      }
    } finally {
      if (request.current === id) {
        request.current = undefined;
        setBusy(undefined);
      }
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !spent && !review && !busy) onClose();
      }}
    >
      <DialogContent size="md" layout="scroll">
        <DialogHeader>
          <DialogTitle>
            {review
              ? "Review changes"
              : creating
                ? "New " + brand + " issue"
                : "Edit " + initial.key}
          </DialogTitle>
          <DialogDescription>
            {editor
              ? editor.viewer + " · " + editor.project + " · " + (site || brand)
              : creating
                ? "Choose the destination for your new issue."
                : "Checking your access to this issue."}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="grid min-w-0 gap-3">
          {busy && <PaneLoading row label={busy} />}
          <FieldError message={error} />
          {!draft && creating && (
            <Field label={linear ? "Team key" : "Project key"}>
              <Input
                autoFocus
                placeholder={linear ? "DEV" : "PROJ"}
                value={key}
                maxLength={64}
                disabled={!!busy}
                onChange={(e) => setKey(e.target.value)}
              />
            </Field>
          )}
          {editor &&
            draft &&
            (review ? (
              <div className="grid gap-2">
                <Text weight="medium" wrap>
                  {creating
                    ? "Create an issue in " + brand + "?"
                    : "Save changes to " +
                      draft.target.key +
                      " in " +
                      brand +
                      "?"}
                </Text>
                {selectedType && <Text wrap>{selectedType.name}</Text>}
                {transition && workflow && (
                  <Text as="div" weight="medium" wrap>
                    {workflow.name} → {transition.to}
                    {transition.to !== transition.name &&
                      " (" + transition.name + ")"}
                  </Text>
                )}
                <Text as="div" wrap>
                  {draft.title.trim()}
                </Text>
                {draft.priority !== null && (
                  <Text size="meta" wrap>
                    {priorities[draft.priority]}
                  </Text>
                )}
                {draft.description !== editor.description && (
                  <Text as="div" wrap className="whitespace-pre-wrap">
                    {draft.description || "Remove the description"}
                  </Text>
                )}
                {!creating && (
                  <Text as="div" size="meta" tone="muted" wrap>
                    {jiraMove
                      ? "Only the status will change."
                      : "Only changed fields will be updated."}
                  </Text>
                )}
              </div>
            ) : (
              <>
                {workflow && (
                  <Field label="Status">
                    <OptionSelect
                      aria-label="Status"
                      value={draft.transitionId ?? ""}
                      disabled={
                        spent ||
                        (!linear && !!fieldsChanged) ||
                        !workflow.options.length
                      }
                      options={[
                        { value: "", label: workflow.name },
                        ...workflow.options.map((row) => ({
                          value: row.id,
                          label:
                            row.name === row.to
                              ? row.to
                              : row.name + " → " + row.to,
                        })),
                      ]}
                      onValueChange={(value) =>
                        change({ transitionId: value || undefined })
                      }
                    />
                  </Field>
                )}
                {workflow && !linear && (
                  <Text size="meta" tone="muted" wrap>
                    Change status separately from text edits. Use Jira for
                    transitions that require additional fields.
                  </Text>
                )}
                {editor.types.length > 0 && (
                  <Field label="Issue type">
                    <OptionSelect
                      aria-label="Issue type"
                      value={draft.issueType ?? ""}
                      options={[
                        ...(!draft.issueType
                          ? [
                              {
                                value: "",
                                label: "Choose an issue type",
                                disabled: true,
                              },
                            ]
                          : []),
                        ...editor.types.map((row) => ({
                          value: row.id,
                          label: row.name,
                        })),
                      ]}
                      onValueChange={(issueType) => change({ issueType })}
                      disabled={spent}
                    />
                  </Field>
                )}
                <Field label="Title">
                  <Input
                    autoFocus
                    value={draft.title}
                    maxLength={255}
                    readOnly={spent || jiraMove}
                    onChange={(e) => change({ title: e.target.value })}
                  />
                </Field>
                {draft.description === null ? (
                  <Text size="meta" tone="muted" wrap>
                    The original description has rich formatting or is too long.
                    Editing the title leaves it intact.
                  </Text>
                ) : (
                  <Field
                    label="Description"
                    error={
                      oversized
                        ? "Keep the description under 32 KB."
                        : undefined
                    }
                  >
                    <Textarea
                      rows={5}
                      value={draft.description}
                      readOnly={spent || jiraMove}
                      maxLength={32000}
                      onChange={(e) => change({ description: e.target.value })}
                    />
                  </Field>
                )}
                {draft.priority !== null && (
                  <Field label="Priority">
                    <OptionSelect
                      aria-label="Priority"
                      value={String(draft.priority)}
                      disabled={spent}
                      options={priorities.map((label, index) => ({
                        label,
                        value: String(index),
                      }))}
                      onValueChange={(value) =>
                        change({ priority: Number(value) })
                      }
                    />
                  </Field>
                )}
              </>
            ))}
        </DialogBody>
        <DialogFooter>
          <Button
            variant="quiet"
            disabled={!!busy}
            onClick={() => (review ? setReview(false) : onClose())}
          >
            {review ? "Back" : spent ? "Close" : "Cancel"}
          </Button>
          {!draft && !busy && (
            <Button
              variant="primary"
              disabled={creating && !validKey}
              onClick={() =>
                void prepare(
                  creating
                    ? { kind: "create", key: key.trim().toUpperCase() }
                    : initial,
                )
              }
            >
              {creating ? (linear ? "Find team" : "Find project") : "Try again"}
            </Button>
          )}
          {draft && !review && !spent && (
            <Button
              variant="primary"
              disabled={!valid || !!busy}
              onClick={() => setReview(true)}
            >
              Review changes
            </Button>
          )}
          {draft && review && (
            <Button
              variant="primary"
              disabled={!valid || !!busy || spent}
              onClick={() => void commit()}
            >
              {creating
                ? "Create issue in " + brand
                : "Save changes in " + brand}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
