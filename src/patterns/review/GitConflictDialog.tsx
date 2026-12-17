// Orca's conflict editor and conflict actions adapted to Misty's reviewed
// save and separate Git index operations. MIT, see NOTICE.
// Copyright (c) 2026 Lovecast Inc.
import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { Textarea } from "../../controls/Textarea";
import { Text } from "../../display/Text";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../overlays/Dialog";
import {
  findGitConflictBlocks,
  getNextConflictNavigationIndex,
} from "./conflict_blocks";
import { ConflictSection } from "./GitConflictReview";
import {
  actionLabels,
  conflictLabels,
  editedText,
  getConflictResolutions,
  hasConflictMarkers,
  resolveBlock,
  type ConflictResolution,
  type GitConflictFile,
  type GitConflictChange,
} from "./conflict_resolution";
export type { GitConflictFile, GitConflictChange } from "./conflict_resolution";

export interface GitConflictDialogProps {
  path: string;
  file?: GitConflictFile;
  pending: boolean;
  error?: string;
  onChange(change: GitConflictChange): void;
  onDirty(dirty: boolean): void;
  onRetry(): void;
  onLink?(): void;
  onClose(): void;
}

// Parent keys the dialog by exact checkout, path and reviewed revision.
// A rejected save leaves the local draft intact until explicitly discarded.
export function GitConflictDialog({
  path,
  file,
  pending,
  error,
  onChange,
  onDirty,
  onRetry,
  onLink,
  onClose,
}: GitConflictDialogProps) {
  const [draft, setDraft] = useState<string>();
  const [confirm, setConfirm] = useState<ConflictResolution | "discard">();
  const [selected, setSelected] = useState(0);
  const [editing, setEditing] = useState(false);
  const text = draft ?? file?.text ?? "";
  const dirty = !!file && file.text !== null && text !== file.text;
  const blocks = useMemo(() => findGitConflictBlocks(text, "file"), [text]);
  const index = Math.max(0, Math.min(blocks.length - 1, selected));
  const block = blocks[index];
  const markers = hasConflictMarkers(text);
  const invalid =
    text.includes("\0") || new TextEncoder().encode(text).length > 1024 * 1024;
  const change = (value: string) => {
    setDraft(value);
    setConfirm(undefined);
    onDirty(value !== file?.text);
  };
  const close = () => {
    if (pending) return;
    if (confirm) setConfirm(undefined);
    else if (dirty) setConfirm("discard");
    else onClose();
  };
  const deleting = confirm === "keep_deletion" && file?.text != null;
  const stage = (action: ConflictResolution) => {
    setConfirm(undefined);
    onChange({ action });
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent size="lg" layout="scroll" hideClose>
        <DialogHeader>
          <DialogTitle>Resolve conflict</DialogTitle>
        </DialogHeader>
        <DialogBody className="grid min-w-0 gap-3">
          <Text size="control" weight="medium" wrap>
            {path}
          </Text>
          {error && (
            <Text size="control" tone="danger" wrap role="alert">
              {error}
            </Text>
          )}
          {pending && (
            <Text size="meta" tone="muted" wrap role="status">
              Checking this file with Git
            </Text>
          )}
          {file && (
            <Text size="meta" tone="changed" wrap>
              {conflictLabels[file.kind]}
              {file.text === null ? ". The file is missing from disk." : ""}
            </Text>
          )}
          {confirm ? (
            <Text size="control" wrap role="alert">
              {confirm === "discard"
                ? "Discard the edits in this dialog? The saved file will stay unchanged."
                : deleting
                  ? "Delete the saved file and stage its deletion? This removes the local copy and cannot be undone here."
                  : confirm === "keep_deletion"
                    ? "Stage the deletion of this missing file?"
                    : "Stage this saved file and mark its conflict as resolved? Other files will stay unchanged."}
            </Text>
          ) : (
            file?.text != null && (
              <>
                {block && (
                  <div className="flex min-w-0 flex-wrap items-center gap-1">
                    <Text
                      size="meta"
                      tone="muted"
                      className="min-w-0 flex-1 tabular-nums"
                      wrap
                      role="status"
                    >
                      Conflict {index + 1} of {blocks.length}, lines{" "}
                      {block.startLine}–{block.endLine}
                    </Text>
                    {!editing && blocks.length > 1 && (
                      <>
                        <IconButton
                          label="Previous conflict"
                          disabled={pending}
                          onClick={() =>
                            setSelected(
                              getNextConflictNavigationIndex({
                                currentIndex: index,
                                direction: "previous",
                                total: blocks.length,
                              }) ?? 0,
                            )
                          }
                        >
                          <ChevronUp />
                        </IconButton>
                        <IconButton
                          label="Next conflict"
                          disabled={pending}
                          onClick={() =>
                            setSelected(
                              getNextConflictNavigationIndex({
                                currentIndex: index,
                                direction: "next",
                                total: blocks.length,
                              }) ?? 0,
                            )
                          }
                        >
                          <ChevronDown />
                        </IconButton>
                      </>
                    )}
                    <Button
                      variant="quiet"
                      disabled={pending}
                      onClick={() => setEditing(!editing)}
                    >
                      {editing ? "Show choices" : "Edit file"}
                    </Button>
                  </div>
                )}
                {block && !editing ? (
                  <>
                    <div className="min-w-0">
                      <ConflictSection title="Current" lines={block.current} />
                      {block.base && (
                        <ConflictSection title="Base" lines={block.base} />
                      )}
                      <ConflictSection
                        title="Incoming"
                        lines={block.incoming}
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(["Current", "Incoming", "Both"] as const).map(
                        (choice) => (
                          <Button
                            key={choice}
                            disabled={pending}
                            onClick={() =>
                              change(resolveBlock(text, block, choice))
                            }
                          >
                            Use {choice.toLowerCase()}
                          </Button>
                        ),
                      )}
                    </div>
                  </>
                ) : (
                  <Textarea
                    variant="code"
                    rows={12}
                    spellCheck={false}
                    autoCorrect="off"
                    disabled={pending}
                    aria-label="Resolution text"
                    className="max-h-96"
                    value={text}
                    onChange={(e) =>
                      change(editedText(text, e.currentTarget.value))
                    }
                  />
                )}
                <Text size="meta" tone={invalid ? "danger" : "muted"} wrap>
                  {invalid
                    ? "Enter text up to 1 MB with no null characters."
                    : markers
                      ? "Resolve all conflict markers before saving or staging."
                      : dirty
                        ? "Save your edits, then review and stage the saved file."
                        : "Git still lists this saved file as unmerged."}
                </Text>
              </>
            )
          )}
        </DialogBody>
        <DialogFooter className="flex-wrap">
          {confirm ? (
            <>
              <Button
                variant="quiet"
                disabled={pending}
                onClick={() => setConfirm(undefined)}
              >
                Cancel
              </Button>
              <Button
                variant={
                  deleting || confirm === "discard" ? "danger" : "primary"
                }
                disabled={pending}
                onClick={() =>
                  confirm === "discard" ? onClose() : stage(confirm)
                }
              >
                {confirm === "discard"
                  ? "Discard edits"
                  : deleting
                    ? "Delete and stage"
                    : confirm === "keep_deletion"
                      ? "Stage deletion"
                      : "Stage file"}
              </Button>
            </>
          ) : (
            <>
              <Button variant="quiet" disabled={pending} onClick={close}>
                Close
              </Button>
              {error && !dirty && !onLink && (
                <Button disabled={pending} onClick={onRetry}>
                  Reload file
                </Button>
              )}
              {onLink && (
                <Button disabled={pending} onClick={onLink}>
                  Link folder
                </Button>
              )}
              {dirty ? (
                <Button
                  variant="primary"
                  disabled={pending || markers || invalid}
                  onClick={() => onChange({ action: "save", content: text })}
                >
                  Save file
                </Button>
              ) : (
                file &&
                getConflictResolutions(file).map((action) => (
                  <Button
                    key={action}
                    variant={
                      action === "keep_deletion" ? "secondary" : "primary"
                    }
                    disabled={
                      pending ||
                      (action !== "keep_deletion" && (markers || invalid))
                    }
                    onClick={() => setConfirm(action)}
                  >
                    {actionLabels[action]}
                  </Button>
                ))
              )}
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
