// Adapted from Orca editor/diff/review/DiffNotesSendMenu.tsx and editor/
// review-note-delivery/notes-copy-clear.tsx. MIT, Copyright (c) 2026 Lovecast Inc.
import { useImperativeHandle, useState, type Ref } from "react";
import { Copy, NotebookPen, Trash2 } from "lucide-react";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { OptionSelect } from "../../controls/OptionSelect";
import { Text } from "../../display/Text";
import { ConfirmDeleteDialog } from "../../overlays/ConfirmDeleteDialog";
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogContent,
  DialogBody,
  DialogDescription,
  DialogFooter,
} from "../../overlays/Dialog";
import type { PRLineNote } from "./PRViewedCheckbox";

type Props = {
  openRef?: Ref<() => void>;
  notes: readonly PRLineNote[];
  onCopy(rows: readonly PRLineNote[]): Promise<void>;
  onClear(rows: readonly PRLineNote[]): void;
  onDraft(rows: readonly PRLineNote[]): boolean;
};

export function PRPrivateNotes({
  openRef,
  notes,
  onCopy,
  onClear,
  onDraft,
}: Props) {
  const [open, setOpen] = useState(false);
  const [path, setPath] = useState("");
  const [pending, setPending] = useState<readonly PRLineNote[]>();
  const [copied, setCopied] = useState(false);
  const [problem, setProblem] = useState("");
  const review = () => {
    setProblem("");
    setCopied(false);
    setOpen(true);
  };
  useImperativeHandle(openRef, () => review);
  const rows = path ? notes.filter((note) => note.path === path) : notes;
  const paths = [...new Set(notes.map((note) => note.path))];
  const copy = async () => {
    setProblem("");
    try {
      await onCopy(rows);
      setCopied(true);
    } catch {
      setProblem(
        "Couldn’t copy these notes. Reopen this review and try again.",
      );
    }
  };
  return (
    <div className="flex shrink-0 items-center gap-2 border-b px-2 py-1">
      <Button variant="quiet" icon={NotebookPen} onClick={review}>
        Private notes ({notes.length})
      </Button>
      <Text size="meta" tone="muted" full>
        Only in this review
      </Text>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="lg" layout="scroll">
          <DialogHeader>
            <DialogTitle>Private review notes</DialogTitle>
            <DialogDescription>
              These notes stay in this window while the review is open. Copy
              them or prepare a private draft before leaving.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="flex min-h-0 flex-col gap-3">
            <OptionSelect
              aria-label="Include notes from"
              value={path || "all:"}
              options={[
                { value: "all:", label: "All files" },
                ...paths.map((file) => ({ value: file, label: file })),
              ]}
              onValueChange={(value) => {
                setPath(value === "all:" ? "" : value);
                setCopied(false);
                setProblem("");
              }}
            />
            <div className="max-h-80 min-h-0 overflow-y-auto">
              {rows.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start gap-2 border-b py-2"
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <Text size="control" weight="medium" wrap>
                      {item.path}
                    </Text>
                    <Text size="meta" tone="muted" wrap>
                      {item.left ? "Original" : "Modified"}{" "}
                      {item.startLine
                        ? "lines " + item.startLine + "–" + item.line
                        : "line " + item.line}
                    </Text>
                    <Text
                      size="control"
                      className="whitespace-pre-wrap break-words"
                      wrap
                    >
                      {item.body}
                    </Text>
                  </div>
                  <IconButton
                    label={
                      "Remove note from " + item.path + " line " + item.line
                    }
                    onClick={() => setPending([item])}
                  >
                    <Trash2 />
                  </IconButton>
                </div>
              ))}
            </div>
            {problem && (
              <Text wrap role="alert" tone="danger">
                {problem}
              </Text>
            )}
          </DialogBody>
          <DialogFooter className="flex-wrap">
            <Button
              variant="quiet"
              disabled={!rows.length}
              onClick={() => setPending(rows)}
            >
              Clear notes
            </Button>
            <Button
              icon={Copy}
              variant="secondary"
              disabled={!rows.length}
              onClick={() => void copy()}
            >
              {copied ? "Copied" : "Copy notes"}
            </Button>
            <Button
              variant="primary"
              disabled={!rows.length}
              onClick={() => {
                if (onDraft(rows)) setOpen(false);
                else setProblem("Refresh the original review to continue.");
              }}
            >
              Prepare private draft
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ConfirmDeleteDialog
        open={!!pending}
        onOpenChange={(next) => {
          if (!next) setPending(undefined);
        }}
        title={
          pending?.length === 1 ? "Remove this note?" : "Clear selected notes?"
        }
        what="The selected private notes will be removed from this review."
        confirmLabel="Remove"
        onConfirm={() => {
          if (!pending) return;
          onClear(pending);
          if (rows.every((row) => pending.includes(row))) {
            setOpen(false);
            setPath("");
          }
          setPending(undefined);
          setCopied(false);
        }}
      />
    </div>
  );
}
