// T3 Code ScheduledTasksSettings.tsx (3230a8a3), adapted for private Misty chats.
// Copyright (c) 2026 T3 Tools Inc. MIT, see NOTICE.
import { useLayoutEffect, useRef, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { Surface } from "../../display/Surface";
import { Text } from "../../display/Text";
import { PaneLoading } from "../../feedback/PaneLoading";
import { ConfirmDeleteDialog } from "../../overlays/ConfirmDeleteDialog";
import { WebhookReview, WebhookTriggerEditor } from "./WebhookTriggerEditor";
import { targetIssue } from "./webhook_draft";
import type { WebhookTriggerRow, WebhookTriggersProps } from "./webhook_types";

type Mode =
  | { kind: "edit"; row?: WebhookTriggerRow }
  | { kind: "enable" | "rotate" | "delete"; row: WebhookTriggerRow }
  | { kind: "discard"; id: string };
function changed(
  before: WebhookTriggerRow | undefined,
  current: readonly WebhookTriggerRow[],
) {
  if (!before) return false;
  return (
    JSON.stringify(before) !==
    JSON.stringify(current.find((row) => row.id === before.id))
  );
}

const fallback =
  "Misty couldn’t complete that action. Check the connection and try again.";
export function WebhookTriggers(props: WebhookTriggersProps) {
  const [mode, setMode] = useState<Mode>();
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [status, setStatus] = useState<string>();
  const lock = useRef(false);
  const active = useRef(false);
  const editing = !!mode || !!props.signingKeyFor;
  const editingChanged = useRef(props.onEditingChange);
  useLayoutEffect(() => {
    editingChanged.current = props.onEditingChange;
  }, [props.onEditingChange]);
  useLayoutEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      editingChanged.current?.(false);
    };
  }, []);
  useLayoutEffect(() => {
    editingChanged.current?.(editing);
  }, [editing]);
  const busy = !!props.busy || pending;
  const row = mode && "row" in mode ? mode.row : undefined;
  const stale = changed(row, props.triggers);
  const error = props.error || problem;
  const select = (next?: Mode) => {
    if (busy || lock.current) return;
    setStatus(undefined);
    setProblem(undefined);
    setMode(next);
  };
  const perform = async (
    action: () => Promise<boolean>,
    message: string,
    close = false,
  ) => {
    if (!active.current || lock.current || busy) return false;
    lock.current = true;
    setPending(true);
    setStatus(undefined);
    setProblem(undefined);
    try {
      const ok = await action();
      if (!active.current) return false;
      if (ok) {
        setStatus(message);
        if (close) setMode(undefined);
      } else setProblem(fallback);
      return ok;
    } catch {
      if (active.current) setProblem(fallback);
      return false;
    } finally {
      lock.current = false;
      if (active.current) setPending(false);
    }
  };
  const keyId = props.signingKeyFor;
  const copyAddress = (id: string) =>
    void perform(() => props.onCopyAddress(id), "Webhook URL copied");
  const unavailable = !props.channels.some(
    (item) => !item.disabled && item.value,
  )
    ? "A writable private agent chat is required."
    : !props.devices.some((item) => !item.disabled && item.value)
      ? "Connect a computer before creating a webhook."
      : undefined;
  const danger =
    mode?.kind === "discard" ||
    mode?.kind === "delete" ||
    mode?.kind === "rotate"
      ? mode
      : undefined;
  return (
    <div className="@container/webhooks flex min-w-0 flex-col gap-3">
      <Text tone="muted" wrap>
        Use GitHub JSON webhooks with an HMAC-SHA256 signature in
        X-Hub-Signature-256. Identical signed bodies are deduplicated for 24
        hours.
      </Text>
      {status && (
        <Text role="status" wrap>
          {status}
        </Text>
      )}
      {busy && <PaneLoading row label="Updating webhooks" />}
      {error && (!mode || mode.kind !== "edit" || keyId) && (
        <Text role="alert" tone="danger" wrap>
          {error}
        </Text>
      )}
      {keyId ? (
        <Surface
          tone="card"
          radius="lg"
          className="flex min-w-0 flex-col gap-3 p-3"
        >
          <Text weight="medium">Save your signing key</Text>
          <Text wrap>
            Copy the key once and paste it into the GitHub webhook secret field.
            Keep it out of prompts and messages. Once dismissed, this key cannot
            be shown again.
          </Text>
          <div className="flex min-w-0 flex-wrap gap-2">
            <Button
              variant="primary"
              disabled={busy}
              onClick={() => {
                void perform(
                  () => props.onCopySigningKey(keyId),
                  "Signing key copied",
                ).then((ok) => {
                  if (ok && active.current) props.onDismissSigningKey(keyId);
                });
              }}
            >
              Copy signing key
            </Button>
            <Button disabled={busy} onClick={() => copyAddress(keyId)}>
              Copy webhook URL
            </Button>
            <Button
              variant="quiet"
              disabled={busy}
              onClick={() => select({ kind: "discard", id: keyId })}
            >
              Discard key
            </Button>
          </div>
        </Surface>
      ) : mode?.kind === "edit" ? (
        <WebhookTriggerEditor
          row={mode.row}
          busy={busy}
          error={error}
          channels={props.channels}
          devices={props.devices}
          stale={stale}
          onCancel={() => select()}
          onSave={(draft) =>
            perform(
              () => props.onSave(draft, mode.row?.id),
              mode.row ? "Webhook updated" : "Webhook created",
              true,
            )
          }
        />
      ) : (
        <>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Button
              icon={Plus}
              variant="primary"
              disabled={busy || !!unavailable}
              onClick={() => select({ kind: "edit" })}
            >
              New webhook
            </Button>
            {props.onRefresh && (
              <IconButton
                disabled={busy}
                label="Refresh webhooks"
                onClick={props.onRefresh}
              >
                <RefreshCw />
              </IconButton>
            )}
          </div>
          {unavailable && (
            <Text size="meta" tone="muted" wrap>
              {unavailable}
            </Text>
          )}
          {!busy && !error && !props.triggers.length && (
            <Text tone="muted" wrap>
              No webhooks in this Space.
            </Text>
          )}
          {props.triggers.map((trigger) => {
            const chat = props.channels.find(
              (item) => item.value === trigger.channelId,
            );
            const device = props.devices.find(
              (item) => item.value === trigger.deviceId,
            );
            const issue = targetIssue(trigger, props);
            return (
              <Surface
                key={trigger.id}
                tone="card"
                radius="lg"
                className="flex min-w-0 flex-col gap-2 p-3"
              >
                <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                  <Text wrap weight="medium" className="min-w-0 wrap-anywhere">
                    {trigger.name}
                  </Text>
                  <Text tone="muted" size="meta">
                    {trigger.enabled ? "Enabled" : "Paused"}
                  </Text>
                </div>
                <Text tone="muted" wrap className="wrap-anywhere">
                  {chat?.label || "Unavailable chat"} /{" "}
                  {device?.label || "Unavailable computer"}
                </Text>
                <Text tone="muted" wrap size="meta" className="wrap-anywhere">
                  {trigger.eventTypes?.join(", ") || "All events"} /{" "}
                  {trigger.branchFilter || "Any branch"} /{" "}
                  {trigger.filters.length === 1
                    ? "1 filter"
                    : trigger.filters.length + " filters"}
                </Text>
                {issue && (
                  <Text tone="muted" wrap>
                    {issue}
                  </Text>
                )}
                <div className="flex min-w-0 flex-wrap gap-2">
                  <Button
                    disabled={busy}
                    onClick={() => select({ kind: "edit", row: trigger })}
                  >
                    Edit
                  </Button>
                  <Button
                    disabled={busy || (!trigger.enabled && !!issue)}
                    onClick={() =>
                      trigger.enabled
                        ? void perform(
                            () => props.onSetEnabled(trigger.id, false),
                            "Webhook paused",
                          )
                        : select({ kind: "enable", row: trigger })
                    }
                  >
                    {trigger.enabled ? "Pause" : "Enable"}
                  </Button>
                  <Button
                    disabled={busy}
                    onClick={() => copyAddress(trigger.id)}
                  >
                    Copy webhook URL
                  </Button>
                  {props.onRotateKey && (
                    <Button
                      variant="quiet"
                      disabled={busy}
                      onClick={() => select({ kind: "rotate", row: trigger })}
                    >
                      Rotate key
                    </Button>
                  )}
                  <Button
                    variant="quiet"
                    disabled={busy}
                    onClick={() => select({ kind: "delete", row: trigger })}
                  >
                    Delete
                  </Button>
                </div>
              </Surface>
            );
          })}
        </>
      )}
      {!keyId && mode?.kind === "enable" && (
        <WebhookReview
          channels={props.channels}
          devices={props.devices}
          draft={{ ...mode.row, enabled: true }}
          busy={busy}
          error={
            stale
              ? "This webhook changed. Reopen and review it again."
              : targetIssue(mode.row, props)
          }
          action="Enable webhook"
          onCancel={() => select()}
          onConfirm={() => {
            if (stale || busy || targetIssue(mode.row, props)) return;
            void perform(
              () => props.onSetEnabled(mode.row.id, true),
              "Webhook enabled",
              true,
            ).then((ok) => {
              if (!ok && active.current) setMode(undefined);
            });
          }}
        />
      )}
      {danger && (
        <ConfirmDeleteDialog
          open
          onOpenChange={(open) => {
            if (!open) setMode(undefined);
          }}
          title={
            danger.kind === "discard"
              ? "Discard this signing key?"
              : danger.kind === "rotate"
                ? "Rotate this signing key?"
                : "Delete this webhook?"
          }
          what={
            danger.kind === "discard"
              ? "This copy disappears. To replace the key you will need to rotate it."
              : danger.kind === "rotate"
                ? "The current key stops working immediately. Update your webhook sender with the new key."
                : "This permanently removes the trigger. Existing threads and queued runs are unchanged."
          }
          confirmLabel={
            danger.kind === "discard"
              ? "Discard"
              : danger.kind === "rotate"
                ? "Rotate key"
                : "Delete"
          }
          confirmDisabled={busy || stale}
          onConfirm={async () => {
            if (danger.kind === "discard") {
              props.onDismissSigningKey(danger.id);
              setMode(undefined);
              return;
            }
            const ok =
              danger.kind === "rotate"
                ? await perform(
                    () =>
                      props.onRotateKey?.(danger.row.id) ??
                      Promise.resolve(false),
                    "Signing key rotated",
                    true,
                  )
                : await perform(
                    () => props.onDelete(danger.row.id),
                    "Webhook deleted",
                    true,
                  );
            if (!ok) throw Error(fallback);
          }}
        >
          {danger.kind !== "discard" && (
            <Text wrap className="wrap-anywhere">
              {danger.row.name}
            </Text>
          )}
          {stale && (
            <Text role="alert" tone="danger" wrap>
              This webhook changed. Reopen and review it again.
            </Text>
          )}
        </ConfirmDeleteDialog>
      )}
    </div>
  );
}
