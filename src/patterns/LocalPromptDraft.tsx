// T3 Code draft landing and draft route, adapted for a local-only prompt.
// The parent's explicit handoff installs the text in Misty's full composer.
import { FilePenLine, Link, RefreshCw, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../controls/Button";
import { Field } from "../controls/Field";
import { IconButton } from "../controls/IconButton";
import { OptionSelect } from "../controls/OptionSelect";
import { Pressable } from "../controls/Pressable";
import { Textarea } from "../controls/Textarea";
import { Text } from "../display/Text";
import { OverflowFadeText } from "../layout/OverflowFadeText";

type Preview = { id: string; savedAt: number; preview: string };
function timestamp(time: number) {
  return new Date(time).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function LocalPromptDraft({
  spaceName,
  prompt,
  savedAt,
  dirty,
  busy,
  error,
  children,
  onChange,
  onSave,
  onCopy,
  onDiscard,
  onOpenList,
  onSaveCopy,
}: {
  spaceName: string;
  prompt: string;
  savedAt?: number;
  dirty: boolean;
  busy: boolean;
  error?: string;
  children?: ReactNode;
  onChange(value: string): void;
  onSave(): void;
  onCopy(): void;
  onDiscard(): void;
  onOpenList(): void;
  onSaveCopy(): void;
}) {
  const canSave = !!prompt.trim() && dirty && !busy;
  return (
    <main
      aria-label="Local draft"
      className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto"
    >
      <div className="mx-auto flex w-full min-w-0 max-w-3xl flex-col gap-4 p-4">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Text size="page" weight="semibold">
            {savedAt ? "Local draft" : "Local drafts"}
          </Text>
          {savedAt && (
            <div className="ml-auto flex items-center gap-1">
              <IconButton
                label="Copy local draft link"
                disabled={busy || dirty}
                onClick={onCopy}
              >
                <Link />
              </IconButton>
              <IconButton
                label="Discard local draft"
                disabled={busy}
                onClick={onDiscard}
              >
                <Trash2 />
              </IconButton>
              <Button variant="quiet" onClick={onOpenList} disabled={busy}>
                All drafts
              </Button>
            </div>
          )}
        </div>
        <Text size="control" tone="muted" wrap>
          Private to your profile in {spaceName}. Misty encrypts the prompt text
          on this device. Saved drafts exclude files, quotes and browser
          context. Leave out passwords and API keys.
        </Text>
        <Field label={savedAt ? "Saved prompt" : "New draft"}>
          <Textarea
            aria-label="Prompt"
            rows={7}
            value={prompt}
            placeholder="What would you like to work on?"
            spellCheck={false}
            disabled={busy}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={(event) => {
              if (
                (event.ctrlKey || event.metaKey) &&
                event.key.toLowerCase() === "s"
              ) {
                event.preventDefault();
                event.stopPropagation();
                if (canSave) onSave();
              }
            }}
          />
        </Field>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Text size="meta" tone="muted" role="status" className="mr-auto" wrap>
            {dirty
              ? "Unsaved changes"
              : savedAt
                ? "Text saved on " + timestamp(savedAt)
                : "Text only. Save before closing this tab."}
          </Text>
          {savedAt && dirty && (
            <Button variant="quiet" disabled={!canSave} onClick={onSaveCopy}>
              Save a copy
            </Button>
          )}
          <Button variant="primary" disabled={!canSave} onClick={onSave}>
            {savedAt ? "Save changes" : "Save local draft"}
          </Button>
        </div>
        {error && (
          <Text size="control" tone="danger" role="alert" wrap>
            {error}
          </Text>
        )}
        {children}
      </div>
    </main>
  );
}

export function LocalDraftList({
  rows,
  busy,
  onOpen,
  onReload,
}: {
  rows: Preview[];
  busy: boolean;
  onOpen(id: string): void;
  onReload(): void;
}) {
  return (
    <section
      aria-label="Saved local drafts"
      className="flex min-w-0 flex-col gap-1 border-t pt-3"
    >
      <div className="flex items-center justify-between gap-2">
        <Text size="control" weight="medium">
          Saved drafts
        </Text>
        <IconButton
          label="Refresh local drafts"
          disabled={busy}
          onClick={onReload}
        >
          <RefreshCw />
        </IconButton>
      </div>
      {rows.length ? (
        rows.map((row) => (
          <Pressable
            key={row.id}
            wash="control"
            disabled={busy}
            onClick={() => onOpen(row.id)}
            className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-md px-2 py-2 text-left"
          >
            <FilePenLine className="size-4 shrink-0" aria-hidden />
            <Text size="control" className="min-w-0 flex-1">
              <OverflowFadeText>{row.preview}</OverflowFadeText>
            </Text>
            <Text size="meta" tone="muted">
              {timestamp(row.savedAt)}
            </Text>
          </Pressable>
        ))
      ) : (
        <Text size="control" tone="muted" wrap>
          No saved drafts in this Space.
        </Text>
      )}
    </section>
  );
}

export type DraftDestination = "existing" | "new";
type DraftPicker = {
  options: { value: string; label: string }[];
  value: string;
  onChange(value: string): void;
};
export function LocalDraftHandoff({
  kind,
  options,
  choice,
  busy,
  onLoad,
  onChoice,
  onConfirm,
  onCancel,
  canContinue = true,
  engines,
  computers,
}: {
  kind?: DraftDestination;
  options: { value: string; label: string }[];
  choice: string;
  busy: boolean;
  onLoad(kind: DraftDestination): void;
  onChoice(choice: string): void;
  onConfirm(): void;
  onCancel(): void;
  canContinue?: boolean;
  engines?: DraftPicker;
  computers?: DraftPicker & { checked: boolean; onCheck(): void };
}) {
  const create = kind === "new";
  const label = create ? "Private agent" : "Private thread";
  return (
    <section
      aria-label="Continue in Workbench"
      className="grid min-w-0 gap-3 border-t pt-3"
    >
      <Text size="control" weight="medium">
        Continue in Workbench
      </Text>
      <Text size="control" tone="muted" wrap>
        {create
          ? "Create an empty private thread. The prompt stays on this device until you send it."
          : "Open a copy in a private composer. Your local draft stays here. You decide when to send."}
      </Text>
      {create && engines && engines.options.length > 0 && (
        <Field label="Local CLI">
          <OptionSelect
            aria-label="Local CLI"
            value={engines.value}
            options={[
              { value: "", label: "All local CLIs" },
              ...engines.options,
            ]}
            onValueChange={engines.onChange}
            disabled={busy}
          />
        </Field>
      )}
      {kind &&
        (options.length ? (
          <Field label={label}>
            <OptionSelect
              aria-label={label}
              value={choice}
              options={options}
              disabled={busy}
              placeholder={create ? "Choose an agent" : "Choose a thread"}
              onValueChange={onChoice}
            />
          </Field>
        ) : (
          <Text size="control" tone="muted" wrap>
            {create
              ? "No private agents are available here."
              : "No writable private threads are available here."}
          </Text>
        ))}
      {create && choice && computers && (
        <>
          {computers.checked && computers.options.length > 0 ? (
            <Field label="Approved computer">
              <OptionSelect
                aria-label="Approved computer"
                value={computers.value}
                options={[
                  { value: "", label: "Keep current selection" },
                  ...computers.options,
                ]}
                onValueChange={computers.onChange}
                disabled={busy}
              />
            </Field>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="quiet"
                onClick={computers.onCheck}
                disabled={busy}
              >
                {computers.checked ? "Check again" : "Choose computer"}
              </Button>
              {computers.checked && (
                <Text size="control" tone="muted" role="status" wrap>
                  None of your computers are ready for this CLI. You can still
                  draft here.
                </Text>
              )}
            </div>
          )}
          {computers.value && (
            <Text size="meta" tone="muted" wrap>
              Creating the thread also selects this computer for this agent’s
              channel in this session. Check the device in the composer before
              sending.
            </Text>
          )}
        </>
      )}
      {kind && !canContinue && (
        <Text size="meta" tone="muted" wrap>
          Write a prompt to continue.
        </Text>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {!kind ? (
          <>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => onLoad("existing")}
            >
              Choose private thread
            </Button>
            <Button
              variant="quiet"
              disabled={busy}
              onClick={() => onLoad("new")}
            >
              New private thread
            </Button>
          </>
        ) : (
          <>
            <Button variant="quiet" disabled={busy} onClick={onCancel}>
              Cancel
            </Button>
            {!!options.length && (
              <Button
                variant="primary"
                disabled={busy || !choice || !canContinue}
                onClick={onConfirm}
              >
                {create ? "Create empty thread" : "Open unsent draft"}
              </Button>
            )}
          </>
        )}
      </div>
    </section>
  );
}
