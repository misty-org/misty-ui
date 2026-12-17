// T3 Code ScheduledTasksSettings/WebhookFiltersField (3230a8a3) with signed JSON only.
// Copyright (c) 2026 T3 Tools Inc. MIT, see NOTICE.
import { Plus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "../../controls/Button";
import { Field } from "../../controls/Field";
import { IconButton } from "../../controls/IconButton";
import { Input } from "../../controls/Input";
import { OptionSelect } from "../../controls/OptionSelect";
import { Switch } from "../../controls/Switch";
import { Textarea } from "../../controls/Textarea";
import { Surface } from "../../display/Surface";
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
import {
  emptyFilter,
  filterChoices,
  maxFilters,
  parseWebhook,
  webhookForm,
  type WebhookFilterDraft,
  type Targets,
} from "./webhook_draft";
import type { WebhookTriggerDraft, WebhookTriggerRow } from "./webhook_types";

function Filters({
  filters,
  disabled,
  onChange,
}: {
  filters: readonly WebhookFilterDraft[];
  disabled: boolean;
  onChange(filters: readonly WebhookFilterDraft[]): void;
}) {
  function update(id: string, patch: Partial<WebhookFilterDraft>) {
    onChange(
      filters.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    );
  }
  return (
    <div className="grid min-w-0 gap-2">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <Text weight="medium">
          Filters ({filters.length}/{maxFilters})
        </Text>
        <Button
          icon={Plus}
          disabled={disabled || filters.length >= maxFilters}
          onClick={() => onChange([...filters, emptyFilter()])}
        >
          Add filter
        </Button>
      </div>
      <Text tone="muted" size="meta" wrap>
        All filters must match the signed JSON body. Use body.labels[].name for
        any label. For “Is one of”, separate values with commas.
      </Text>
      {filters.map((filter, index) => {
        const label = "Filter " + (index + 1);
        return (
          <div
            key={filter.id}
            className="grid min-w-0 gap-2 border-t border-charcoal-border pt-2"
          >
            <div className="flex min-w-0 items-center gap-2">
              <Input
                aria-label={label + " path"}
                placeholder="body.action"
                disabled={disabled}
                autoComplete="off"
                value={filter.path}
                onChange={(event) =>
                  update(filter.id, { path: event.target.value })
                }
              />
              <IconButton
                label={"Remove filter " + (index + 1)}
                disabled={disabled}
                onClick={() =>
                  onChange(filters.filter((row) => row.id !== filter.id))
                }
              >
                <Trash2 />
              </IconButton>
            </div>
            <div className="flex min-w-0 flex-wrap gap-2">
              <div className="grid min-w-0 flex-1 basis-36 grid-cols-1">
                <OptionSelect
                  aria-label={label + " test"}
                  options={filterChoices}
                  disabled={disabled}
                  value={filter.op}
                  onValueChange={(value) => {
                    const op = filterChoices.find(
                      (choice) => choice.value === value,
                    )?.value;
                    if (op) update(filter.id, { op });
                  }}
                />
              </div>
              {filter.op !== "exists" && (
                <Input
                  aria-label={label + " value"}
                  disabled={disabled}
                  className="flex-1 basis-44"
                  autoComplete="off"
                  placeholder={
                    filter.op === "in" ? "opened, reopened" : "opened"
                  }
                  value={filter.value}
                  onChange={(event) =>
                    update(filter.id, { value: event.target.value })
                  }
                />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function WebhookReview({
  draft,
  channels,
  devices,
  busy,
  error,
  action,
  onCancel,
  onConfirm,
}: Targets & {
  draft: WebhookTriggerDraft;
  busy: boolean;
  error?: string;
  action: string;
  onCancel(): void;
  onConfirm(): void;
}) {
  const cancel = useRef<HTMLButtonElement>(null);
  const chat = channels.find(
    (row) => row.value === draft.channelId && !row.disabled,
  );
  const device = devices.find(
    (row) => row.value === draft.deviceId && !row.disabled,
  );
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onCancel();
      }}
    >
      <DialogContent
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
          <DialogTitle>Review webhook</DialogTitle>
          <DialogDescription className="wrap-anywhere">
            {draft.name}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="grid min-w-0 gap-3 wrap-anywhere">
          <Text wrap weight="medium">
            {chat?.label ?? "Unavailable chat"} /{" "}
            {device?.label ?? "Unavailable computer"}
          </Text>
          <Text wrap>
            {draft.enabled
              ? "Matching requests automatically queue a local CLI run in this private chat on the selected computer."
              : "This webhook will stay paused until you enable it."}
          </Text>
          <Text tone="muted" wrap>
            Only use trusted senders. Identical signed bodies are deduplicated
            for 24 hours.
          </Text>
          <Text wrap>Events {draft.eventTypes?.join(", ") || "*"}</Text>
          <Text wrap>Branch {draft.branchFilter || "Any"}</Text>
          {draft.filters.map((filter, index) => (
            <Text key={index} size="meta" wrap>
              {filter.path}{" "}
              {
                filterChoices.find((choice) => choice.value === filter.op)
                  ?.label
              }{" "}
              {filter.op === "exists"
                ? ""
                : filter.op === "in"
                  ? filter.value.join(", ")
                  : JSON.stringify(filter.value)}
            </Text>
          ))}
          <Text wrap className="whitespace-pre-wrap">
            {draft.prompt}
          </Text>
          {error && (
            <Text role="alert" tone="danger" wrap>
              {error}
            </Text>
          )}
        </DialogBody>
        <DialogFooter className="flex-wrap">
          <Button
            variant="quiet"
            ref={cancel}
            disabled={busy}
            onClick={onCancel}
          >
            Back
          </Button>
          <Button
            variant="primary"
            disabled={busy || !!error || !chat || !device}
            onClick={onConfirm}
          >
            {action}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function WebhookTriggerEditor({
  row,
  channels,
  devices,
  busy,
  stale,
  error,
  onCancel,
  onSave,
}: Targets & {
  row?: WebhookTriggerRow;
  busy: boolean;
  stale: boolean;
  error?: string;
  onCancel(): void;
  onSave(draft: WebhookTriggerDraft): Promise<boolean>;
}) {
  const [form, setForm] = useState(() => webhookForm(row));
  const [attempted, setAttempted] = useState(false);
  const [review, setReview] = useState<WebhookTriggerDraft>();
  const result = parseWebhook(form, { channels, devices });
  const issue = stale
    ? "This webhook changed elsewhere. Cancel and reopen it before saving."
    : attempted && "error" in result
      ? result.error
      : undefined;
  const locked = busy || !!review;
  return (
    <Surface tone="card" radius="lg" className="grid min-w-0 gap-3 p-3">
      <Text weight="medium">{row ? "Edit webhook" : "New webhook"}</Text>
      <Field label="Name">
        <Input
          disabled={locked}
          autoFocus
          autoComplete="off"
          value={form.name}
          onChange={(event) => setForm({ ...form, name: event.target.value })}
        />
      </Field>
      <div className="grid min-w-0 grid-cols-1 gap-3 @lg/webhooks:grid-cols-2">
        <Field label="Private agent chat" className="min-w-0 grid-cols-1">
          <OptionSelect
            aria-label="Private agent chat"
            disabled={locked}
            value={form.channelId}
            options={channels}
            placeholder="Choose a private chat"
            onValueChange={(channelId) => setForm({ ...form, channelId })}
          />
        </Field>
        <Field label="Computer" className="min-w-0 grid-cols-1">
          <OptionSelect
            aria-label="Computer"
            disabled={locked}
            value={form.deviceId}
            options={devices}
            placeholder="Choose a computer"
            onValueChange={(deviceId) => setForm({ ...form, deviceId })}
          />
        </Field>
      </div>
      <Field label="GitHub events">
        <Input
          disabled={locked}
          value={form.eventNames}
          placeholder="push, pull_request"
          autoComplete="off"
          onChange={(event) =>
            setForm({ ...form, eventNames: event.target.value })
          }
        />
      </Field>
      <Text size="meta" tone="muted" wrap>
        Separate event names with commas. Use * for all events. Event headers
        are unsigned, so use body filters for trusted conditions.
      </Text>
      <Field label="Branch (optional)">
        <Input
          disabled={locked}
          value={form.branchFilter}
          placeholder="main or release/*"
          autoComplete="off"
          onChange={(event) =>
            setForm({ ...form, branchFilter: event.target.value })
          }
        />
      </Field>
      <Filters
        filters={form.filters}
        disabled={locked}
        onChange={(filters) => setForm({ ...form, filters })}
      />
      <Field label="Prompt">
        <Textarea
          disabled={locked}
          rows={4}
          className="min-w-0"
          autoComplete="off"
          value={form.prompt}
          placeholder="Summarize the changes in {{body.pull_request.title}}"
          onChange={(event) => setForm({ ...form, prompt: event.target.value })}
        />
      </Field>
      <Text size="meta" tone="muted" wrap className="wrap-anywhere">
        {
          "Use {{event}}, {{body}}, {{payload}} or a field such as {{body.action}} for request data. Leave credentials out of the prompt and payload."
        }
      </Text>
      <Field label="Enable automatic runs" layout="inline">
        <Switch
          aria-label="Enable automatic runs"
          disabled={locked}
          checked={form.enabled}
          onCheckedChange={(enabled) => setForm({ ...form, enabled })}
        />
      </Field>
      {(issue || error) && (
        <Text role="alert" wrap tone="danger">
          {issue || error}
        </Text>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="quiet" disabled={locked} onClick={onCancel}>
          Cancel
        </Button>
        <Button
          variant="primary"
          disabled={locked || stale}
          onClick={() => {
            setAttempted(true);
            if ("draft" in result) setReview(result.draft);
          }}
        >
          Review webhook
        </Button>
      </div>
      {review && (
        <WebhookReview
          draft={review}
          channels={channels}
          devices={devices}
          busy={busy}
          error={issue}
          action={row ? "Save changes" : "Create webhook"}
          onCancel={() => setReview(undefined)}
          onConfirm={() => {
            if (busy || stale || "error" in result) return;
            void onSave(review).then((ok) => {
              if (!ok) setReview(undefined);
            });
          }}
        />
      )}
    </Surface>
  );
}
