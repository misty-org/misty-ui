import { useRef, useState } from "react";
import { Button } from "../../controls/Button";
import { Textarea } from "../../controls/Textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogFooter,
} from "../../overlays/Dialog";
import { ConfirmDeleteDialog } from "../../overlays/ConfirmDeleteDialog";
import { Text } from "../../display/Text";

export interface NewFileDraftProps {
  extension: string;
  source: string;
  initialText: string;
  /** False when the person dismissed the native save dialog. */
  onSave: (text: string) => Promise<boolean>;
  onClose: () => void;
}

/** Untitled plugin files stay plain text in memory until the person chooses a destination. */
export function NewFileDraft({
  extension,
  initialText,
  source,
  onSave,
  onClose,
}: NewFileDraftProps) {
  const [text, setText] = useState(initialText);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const [discard, setDiscard] = useState(false);
  const close = () => {
    if (saving.current) return;
    if (text !== initialText) setDiscard(true);
    else onClose();
  };
  const save = async () => {
    if (saving.current || discard) return;
    saving.current = true;
    setBusy(true);
    setError(undefined);
    try {
      if (await onSave(text)) onClose();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : typeof e === "string"
            ? e
            : "Couldn’t save this file.",
      );
    } finally {
      setBusy(false);
      saving.current = false;
    }
  };
  return (
    <Dialog
      open
      onOpenChange={(value) => {
        if (!value) close();
      }}
    >
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>Untitled{extension}</DialogTitle>
        </DialogHeader>
        <DialogBody className="grid min-w-0 gap-3">
          <Text size="meta" tone="muted" wrap>
            Template from {source}. Review the text before saving it to a new
            file.
          </Text>
          <Textarea
            autoFocus
            aria-label="File contents"
            variant="code"
            spellCheck={false}
            value={text}
            className="max-h-[50dvh] min-h-48"
            disabled={busy}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
                e.preventDefault();
                e.stopPropagation();
                void save();
              }
            }}
          />
          {error && (
            <div role="alert">
              <Text size="meta" tone="danger" wrap>
                {error}
              </Text>
            </div>
          )}
        </DialogBody>
        <DialogFooter>
          <Button variant="quiet" onClick={close} disabled={busy}>
            Cancel
          </Button>
          <Button variant="primary" onClick={() => void save()} disabled={busy}>
            Save as…
          </Button>
        </DialogFooter>
        <ConfirmDeleteDialog
          open={discard}
          onOpenChange={setDiscard}
          title="Discard this draft?"
          what="Your changes to the template will be lost."
          confirmLabel="Discard"
          onConfirm={onClose}
        />
      </DialogContent>
    </Dialog>
  );
}
