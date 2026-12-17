// Adapted from Orca browser-pane/annotate/browser-guest-grab-banner and
// browser-page-annotation-tray. MIT, Copyright (c) 2026 Lovecast Inc. See NOTICE.
import { Copy, MessageSquarePlus, MousePointer2, Send, X } from "lucide-react";
import { useState } from "react";
import { Button } from "../controls/Button";
import { IconButton } from "../controls/IconButton";
import { Textarea } from "../controls/Textarea";
import { Text } from "../display/Text";
import { MenuItem } from "../overlays/MenuItem";

export type BrowserPickMode = "copy" | "annotate";

export function BrowserPickMenu({
  onStart,
}: {
  onStart(mode: BrowserPickMode): void;
}) {
  return (
    <>
      <MenuItem
        icon={MousePointer2}
        label="Grab page element"
        onSelect={() => onStart("copy")}
      />
      <MenuItem
        icon={MessageSquarePlus}
        label="Annotate page element"
        shortcut="⌘⇧C"
        onSelect={() => onStart("annotate")}
      />
    </>
  );
}

export interface BrowserElementPickerProps {
  mode: BrowserPickMode;
  selector?: string;
  onCopy(note: string): Promise<void>;
  onSendToChat?(note: string): Promise<void>;
  onCancel(): void;
}

export function BrowserElementPicker({
  mode,
  selector,
  onCopy,
  onSendToChat,
  onCancel,
}: BrowserElementPickerProps) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const annotate = mode === "annotate";
  return (
    <section
      aria-label={annotate ? "Annotate page element" : "Grab page element"}
      className="flex min-w-0 shrink-0 flex-col gap-1.5 px-2 py-1.5"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || event.nativeEvent.isComposing) return;
        event.stopPropagation();
        event.preventDefault();
        onCancel();
      }}
    >
      <div className="flex min-w-0 items-center gap-1.5">
        <Text size="meta" className="min-w-0 flex-1" role="status">
          {selector
            ? "Selected element"
            : "Click an element on this page. Esc cancels."}
        </Text>
        <IconButton
          size="sm"
          label="Cancel element selection"
          onClick={onCancel}
        >
          <X />
        </IconButton>
      </div>
      {selector && (
        <>
          <Text
            size="caption"
            tone="muted"
            className="max-h-16 overflow-auto break-all font-mono"
            wrap
          >
            {selector}
          </Text>
          {annotate && (
            <Textarea
              aria-label="Element note"
              rows={2}
              maxLength={2000}
              placeholder="What should change here?"
              value={note}
              onChange={(event) => setNote(event.currentTarget.value)}
            />
          )}
          <div className="flex min-w-0 items-center justify-end gap-2">
            <Button
              size="sm"
              variant={onSendToChat ? "secondary" : undefined}
              icon={Copy}
              disabled={busy || (annotate && !note.trim())}
              onClick={async () => {
                setBusy(true);
                try {
                  await onCopy(annotate ? note.trim() : "");
                } finally {
                  setBusy(false);
                }
              }}
            >
              {annotate ? "Copy note and selector" : "Copy selector"}
            </Button>
            {onSendToChat && (
              <Button
                size="sm"
                variant="primary"
                icon={Send}
                disabled={busy || (annotate && !note.trim())}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await onSendToChat(annotate ? note.trim() : "");
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Send to chat
              </Button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
