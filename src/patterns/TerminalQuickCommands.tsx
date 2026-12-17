// Adapted from Orca TabBarQuickCommandsMenuContent.tsx and TabBarQuickCommandsMenu.tsx.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE. Revision 298e0587.
import { useRef, useState, type ClipboardEvent } from "react";
import { Button } from "../controls/Button";
import { Checkbox } from "../controls/Checkbox";
import { ChoiceList } from "../controls/ChoiceList";
import { Input } from "../controls/Input";
import { Textarea } from "../controls/Textarea";
import { Text } from "../display/Text";
import { PaneLoading } from "../feedback/PaneLoading";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogDescription,
  DialogTitle,
  DialogBody,
  DialogFooter,
} from "../overlays/Dialog";
import {
  getTerminalQuickCommandPickerValue,
  invalidQuickCommandText,
  quickCommandIssue,
  searchTerminalQuickCommands,
  type TerminalQuickCommand,
} from "./quick_command";

function ReviewedText({ text }: { text: string }) {
  return (
    <Text
      as="div"
      dir="ltr"
      className="max-h-32 min-w-0 select-text overflow-auto rounded-md bg-row-hover p-2 font-mono whitespace-pre-wrap [overflow-wrap:anywhere]"
      wrap
    >
      {text}
    </Text>
  );
}
export function TerminalQuickCommands({
  commands,
  mostRecent,
  context,
  busy,
  error,
  onClose,
  onSave,
  onDelete,
  onOpen,
  onCopy,
}: {
  commands: readonly TerminalQuickCommand[];
  mostRecent?: string;
  context: string;
  busy: boolean;
  error?: string;
  onClose(): void;
  onSave(row: TerminalQuickCommand): boolean;
  onDelete(row: TerminalQuickCommand): boolean;
  onOpen(row: TerminalQuickCommand): void;
  onCopy(row: TerminalQuickCommand): void;
}) {
  const [query, setQuery] = useState("");
  const [preferred, setPreferred] = useState(mostRecent ?? "");
  const [editing, setEditing] = useState<TerminalQuickCommand>();
  const [remove, setRemove] = useState<TerminalQuickCommand>();
  const [pasted, setPasted] = useState(false);
  const [picked, setPicked] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const filtered = searchTerminalQuickCommands(commands, query);
  const value =
    filtered.find((row) => row.id === picked)?.id ??
    getTerminalQuickCommandPickerValue({
      preferredCommandId: preferred,
      filteredCommands: filtered,
      rawQuery: query,
    });
  const selected = filtered.find((row) => row.id === value);
  const issue = editing ? quickCommandIssue(editing) : "";
  const paste = (event: ClipboardEvent) => {
    if (invalidQuickCommandText(event.clipboardData.getData("text/plain"))) {
      event.preventDefault();
      setPasted(true);
    }
  };
  const back = () => {
    setPasted(false);
    setEditing(undefined);
    setRemove(undefined);
  };
  const save = () => {
    if (!editing || busy || pasted || issue) return;
    if (!onSave(editing)) return;
    setPreferred(editing.id);
    setPicked("");
    setQuery("");
    back();
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent
        size="md"
        layout="scroll"
        hideClose={busy}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          search.current?.focus();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && event.repeat) event.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>
            {remove
              ? "Delete this quick command?"
              : editing
                ? "Edit quick command"
                : "Quick Commands"}
          </DialogTitle>
          <DialogDescription>
            Saved in this window for {context}. Commands open in a new private
            Shells tab on this computer. Review the prompt before inserting.
            Nothing runs automatically.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="grid min-w-0 content-start gap-3">
          {editing ? (
            <>
              <Input
                aria-label="Command name"
                placeholder="Command name"
                value={editing.label}
                onPaste={paste}
                onChange={(event) => {
                  setPasted(false);
                  setEditing({ ...editing, label: event.target.value });
                }}
              />
              <Textarea
                aria-label="Command text"
                placeholder="Single-line command"
                rows={3}
                spellCheck={false}
                autoCorrect="off"
                autoCapitalize="off"
                value={editing.command}
                onPaste={paste}
                onChange={(event) => {
                  setPasted(false);
                  setEditing({ ...editing, command: event.target.value });
                }}
              />
              <Text size="meta" tone="muted" wrap>
                Keep credentials out of saved commands. Closing this window
                clears the list.
              </Text>
              {(pasted || issue) && (
                <Text role="alert" tone="danger" wrap>
                  {pasted
                    ? "Paste a single line without control or hidden characters."
                    : issue}
                </Text>
              )}
            </>
          ) : remove ? (
            <>
              <Text wrap>{remove.label}</Text>
              <ReviewedText text={remove.command} />
            </>
          ) : (
            <>
              <Input
                aria-label="Search quick commands"
                ref={search}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPicked("");
                }}
                placeholder="Find by name or command"
                disabled={busy}
                onKeyDown={(event) => {
                  if (
                    event.nativeEvent.isComposing ||
                    !filtered.length ||
                    !(event.key === "ArrowDown" || event.key === "ArrowUp")
                  )
                    return;
                  event.preventDefault();
                  const index = filtered.findIndex((row) => row.id === value);
                  setPicked(
                    filtered[
                      (index +
                        (event.key === "ArrowDown" ? 1 : -1) +
                        filtered.length) %
                        filtered.length
                    ]!.id,
                  );
                }}
              />
              {filtered.length ? (
                <div className="max-h-52 overflow-auto">
                  <ChoiceList
                    label="Saved commands"
                    selected={[value]}
                    options={filtered.map(({ id, label }) => ({
                      value: id,
                      label,
                    }))}
                    disabled={busy}
                    onSelect={setPicked}
                  />
                </div>
              ) : (
                <Text tone="muted" wrap>
                  {commands.length
                    ? "No matching commands"
                    : "Add your first command to use it in a new private tab."}
                </Text>
              )}
              {selected && (
                <>
                  <ReviewedText text={selected.command} />
                  <div className="flex flex-wrap items-center gap-1">
                    <Button
                      variant="quiet"
                      disabled={busy}
                      onClick={() => setEditing(selected)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="quiet"
                      disabled={busy}
                      onClick={() => setRemove(selected)}
                    >
                      Delete
                    </Button>
                    <Button
                      variant="quiet"
                      disabled={busy}
                      onClick={() => onCopy(selected)}
                    >
                      Copy command
                    </Button>
                  </div>
                </>
              )}
            </>
          )}
          {busy && <PaneLoading inline label="Opening a private terminal" />}
          {error && (
            <Text role="alert" tone="danger" wrap>
              {error}
            </Text>
          )}
        </DialogBody>
        <DialogFooter>
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => (editing || remove ? back() : onClose())}
          >
            Cancel
          </Button>
          {editing ? (
            <Button
              variant="primary"
              disabled={!!issue || pasted}
              onClick={save}
            >
              Save command
            </Button>
          ) : remove ? (
            <Button
              variant="danger"
              onClick={() => {
                if (onDelete(remove)) {
                  setPicked("");
                  back();
                }
              }}
            >
              Delete command
            </Button>
          ) : (
            <>
              <Button
                disabled={busy}
                onClick={() =>
                  setEditing({
                    id: crypto.randomUUID(),
                    label: "",
                    command: "",
                  })
                }
              >
                Add command
              </Button>
              <Button
                disabled={busy || !selected}
                variant="primary"
                onClick={() => {
                  if (selected) onOpen(selected);
                }}
              >
                Open private tab
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function TerminalQuickPrompt({
  entry,
  ready,
  busy,
  onInsert,
  onCopy,
  onDismiss,
  error,
}: {
  entry: TerminalQuickCommand;
  ready: boolean;
  busy: boolean;
  error?: string;
  onInsert(): void;
  onCopy(): void;
  onDismiss(): void;
}) {
  const [confirmed, setConfirmed] = useState(false);
  return (
    <div
      className="grid max-h-[45%] min-h-0 shrink-0 gap-2 overflow-auto border-b border-charcoal-border p-2"
      role="region"
      aria-label="Review private shell input"
    >
      <Text size="meta" tone="muted" wrap>
        New private tab on this computer. Press Enter yourself to run the
        command after insertion.
      </Text>
      <ReviewedText text={entry.command} />
      {ready ? (
        <label className="flex min-w-0 items-center gap-2">
          <Checkbox
            disabled={busy}
            checked={confirmed}
            onCheckedChange={(value) => setConfirmed(value === true)}
          />
          <Text size="control" wrap>
            I see an empty shell prompt in this tab.
          </Text>
        </label>
      ) : (
        <Text size="meta" tone="muted" wrap>
          Insert requires a fresh prompt with bracketed paste enabled. You can
          copy the command instead.
        </Text>
      )}
      {error && (
        <Text role="alert" wrap tone="danger">
          {error}
        </Text>
      )}
      <div className="flex flex-wrap items-center gap-1">
        <Button disabled={busy} variant="quiet" onClick={onDismiss}>
          Dismiss
        </Button>
        <Button disabled={busy} variant="secondary" onClick={onCopy}>
          Copy command
        </Button>
        <Button
          disabled={busy || !ready || !confirmed}
          variant="primary"
          onClick={() => {
            if (confirmed && ready && !busy) onInsert();
          }}
        >
          Insert without running
        </Button>
      </div>
    </div>
  );
}
