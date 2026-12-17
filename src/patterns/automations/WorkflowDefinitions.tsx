// T3 Code WorkflowDefinitionEditor.tsx (3230a8a3) adapted for Misty.
// Copyright (c) 2026 T3 Tools Inc. MIT, see NOTICE.
import { useRef, type ReactNode, type KeyboardEvent } from "react";
import { FilePlus2, FolderOpen, Import, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "../../controls/Button";
import { Field, FieldError } from "../../controls/Field";
import { IconButton } from "../../controls/IconButton";
import { Textarea } from "../../controls/Textarea";
import { Input } from "../../controls/Input";
import { FileInput } from "../../controls/FileInput";
import { OptionSelect } from "../../controls/OptionSelect";
import { Text } from "../../display/Text";
import { PaneLoading } from "../../feedback/PaneLoading";
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogContent,
  DialogBody,
  DialogFooter,
} from "../../overlays/Dialog";

export type WorkflowInput = {
  name: string;
} & (
  { kind: "number" | "string" } | { kind: "choice"; choices: readonly string[] }
);

type RunInputs = {
  fields: readonly WorkflowInput[];
  values: ReadonlyMap<string, string>;
  error?: string;
  onChange: (name: string, value: string) => void;
};

function WorkflowInputs({ input, busy }: { input: RunInputs; busy: boolean }) {
  return (
    <div className="grid min-w-0 gap-2 border-t border-charcoal-border pt-3">
      <Text weight="medium">Run inputs</Text>
      <Text size="meta" tone="muted" wrap>
        Values appear in the title or prompts you review. The file stays
        unchanged. Leave credentials out.
      </Text>
      {input.fields.map((field) => {
        const value = input.values.get(field.name) ?? "";
        const update = (value: string) => input.onChange(field.name, value);
        return (
          <Field key={field.name} label={field.name}>
            {field.kind === "choice" ? (
              <OptionSelect
                aria-label={field.name}
                value={value}
                disabled={busy}
                options={field.choices.map((choice) => ({
                  value: choice,
                  label: choice,
                }))}
                placeholder="Choose a value"
                onValueChange={update}
              />
            ) : field.kind === "number" ? (
              <Input
                aria-label={field.name}
                disabled={busy}
                inputMode="decimal"
                placeholder="Enter a number"
                autoComplete="off"
                value={value}
                onChange={(event) => update(event.target.value)}
              />
            ) : (
              <Textarea
                aria-label={field.name}
                disabled={busy}
                rows={2}
                autoComplete="off"
                value={value}
                onChange={(event) => update(event.target.value)}
              />
            )}
          </Field>
        );
      })}
      {input.error && (
        <Text size="meta" tone="muted" wrap role="status">
          {input.error}
        </Text>
      )}
    </div>
  );
}
export type WorkflowDefinitionsProps = {
  input?: RunInputs;
  names: readonly string[];
  name?: string;
  draftName?: string;
  busy: boolean;
  dirty: boolean;
  status?: string;
  error?: string;
  issue?: { line?: number; message: string };
  incompatible?: { line?: number; message: string };
  summary?: string;
  stale?: "changed" | "deleted";
  editor?: ReactNode;
  onSelect: (name: string) => void;
  onName: (name: string) => void;
  onNew: () => void;
  onImport: (file: File) => void;
  onRefresh: () => void;
  onReveal: () => void;
  onReplace: () => void;
  onReload: () => void;
  onUse: () => void;
  onDelete: () => void;
  onClose: () => void;
  onKeyDown: (event: KeyboardEvent) => void;
};

function problemText(problem: { line?: number; message: string }) {
  return (problem.line ? "Line " + problem.line + ". " : "") + problem.message;
}

export function WorkflowDefinitions(props: WorkflowDefinitionsProps) {
  const {
    name,
    names,
    draftName,
    busy,
    dirty,
    error,
    issue,
    incompatible,
    summary,
    editor,
    status,
    stale,
  } = props;
  const picker = useRef<HTMLInputElement>(null);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) props.onClose();
      }}
    >
      <DialogContent hideClose size="xl" onKeyDownCapture={props.onKeyDown}>
        <DialogHeader>
          <DialogTitle>Workflow definitions</DialogTitle>
          <DialogDescription>
            Files stay on this computer in the current Space. Saving never
            starts a workflow.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="grid min-w-0 gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-1">
            <div className="min-w-0 grow basis-44">
              <OptionSelect
                aria-label="Definition file"
                disabled={busy || !names.length}
                options={names.map((file) => ({ value: file, label: file }))}
                value={name && names.includes(name) ? name : ""}
                placeholder={names.length ? "Choose a file" : "No saved files"}
                onValueChange={props.onSelect}
                className="w-full"
              />
            </div>
            <Button
              variant="secondary"
              icon={FilePlus2}
              disabled={busy}
              onClick={props.onNew}
            >
              New file
            </Button>
            <FileInput
              ref={picker}
              aria-label="Import definition"
              accept=".ts,.js,.mjs,.mts"
              onChange={(e) => {
                const file = e.currentTarget.files?.[0];
                e.currentTarget.value = "";
                if (file) props.onImport(file);
              }}
            />
            <IconButton
              label="Import workflow file"
              disabled={busy}
              onClick={() => picker.current?.click()}
            >
              <Import />
            </IconButton>
            <IconButton
              label="Show workflow folder"
              disabled={busy}
              onClick={props.onReveal}
            >
              <FolderOpen />
            </IconButton>
            <IconButton
              label="Refresh definitions"
              disabled={busy}
              onClick={props.onRefresh}
            >
              <RefreshCw />
            </IconButton>
            {name && (
              <IconButton
                label="Delete workflow file"
                disabled={busy || !!stale}
                onClick={props.onDelete}
              >
                <Trash2 />
              </IconButton>
            )}
          </div>
          {draftName !== undefined && (
            <Field label="File name">
              <Input
                disabled={busy}
                autoFocus
                placeholder="review.ts"
                maxLength={128}
                value={draftName}
                onChange={(event) => props.onName(event.target.value)}
              />
            </Field>
          )}
          {error && <FieldError message={error} />}
          {stale && (
            <div className="flex flex-wrap items-center gap-2">
              <Text size="control" tone="waiting" wrap role="alert">
                {stale === "deleted"
                  ? "This file was deleted outside the editor."
                  : "This file changed outside the editor."}{" "}
                Your draft is still here.
              </Text>
              <Button
                disabled={busy}
                variant="secondary"
                onClick={props.onReload}
              >
                {stale === "deleted" ? "Discard draft" : "Reload from disk"}
              </Button>
              <Button
                disabled={busy || !!issue}
                variant="secondary"
                onClick={props.onReplace}
              >
                {stale === "deleted" ? "Recreate file" : "Replace on disk"}
              </Button>
            </div>
          )}
          {editor ? (
            <div className="flex h-[42vh] min-h-48 min-w-0 overflow-hidden border border-charcoal-border">
              {editor}
            </div>
          ) : (
            !busy && (
              <Text size="control" tone="muted" wrap>
                Choose a file, import a workflow or start a new file from the
                steps in the form.
              </Text>
            )
          )}
          {issue && <FieldError message={problemText(issue)} />}
          {incompatible && (
            <Text role="status" size="control" tone="waiting" wrap>
              {problemText(incompatible)} You can save the source here. Only
              supported agent steps and approvals can run in Misty.
            </Text>
          )}
          {summary && (
            <Text size="control" wrap>
              {summary}
            </Text>
          )}
          {props.input && <WorkflowInputs input={props.input} busy={busy} />}
          {busy ? (
            <PaneLoading inline label="Updating workflow definitions" />
          ) : (
            status && (
              <Text role="status" size="meta" tone="muted" wrap>
                {status}
              </Text>
            )
          )}
        </DialogBody>
        <DialogFooter>
          <Button variant="quiet" disabled={busy} onClick={props.onClose}>
            Close
          </Button>
          {summary && (
            <Button
              disabled={
                busy || dirty || !!stale || !name || !!props.input?.error
              }
              variant={dirty ? "secondary" : "primary"}
              onClick={props.onUse}
            >
              Review steps
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
