// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE. Revision 298e0587.
import { useState } from "react";
import { Button } from "../controls/Button";
import { Checkbox } from "../controls/Checkbox";
import { Text } from "../display/Text";
import { type TerminalQuickCommand } from "./quick_command";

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
