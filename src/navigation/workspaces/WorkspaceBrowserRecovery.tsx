// Orca browser-hydration-state, adapted for Misty's person-only local previews.
// MIT, Copyright (c) 2026 Lovecast Inc.
import { ArrowLeft, Globe, History, PanelRight, X } from "lucide-react";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { Text } from "../../display/Text";
import { NavRow, NavRowLabel } from "../NavRow";

/** Offers to restore saved preview tabs without loading a page. */
export function WorkspaceBrowserRecovery({
  count,
  origin,
  onRestore,
  onForget,
}: {
  count: number;
  origin: string;
  onRestore(): void;
  onForget(): void;
}) {
  return (
    <div className="flex w-full min-w-0 items-center gap-1">
      <NavRow className="min-w-0 flex-1" tone="page" onClick={onRestore}>
        <History />
        <NavRowLabel className="min-w-0 flex-1">
          {count === 1
            ? "Restore preview tab"
            : "Restore " + count + " preview tabs"}
        </NavRowLabel>
        <Text tone="muted" size="meta">
          {origin.split(":").at(-1)}
        </Text>
      </NavRow>
      <IconButton label="Dismiss saved previews" onClick={onForget}>
        <X />
      </IconButton>
    </div>
  );
}
/** Shows a paused preview and offers to check its original local server before reconnecting. */
export function WorkspaceBrowserPaused({
  origin,
  busy,
  error,
  onReconnect,
  onBack,
  onOpenInspector,
}: {
  origin: string;
  busy: boolean;
  error?: string;
  onReconnect(): void;
  onBack(): void;
  onOpenInspector?(): void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-w-0 items-center gap-2 border-b p-1">
        <Button variant="quiet" icon={ArrowLeft} onClick={onBack}>
          Back to workspace
        </Button>
        {onOpenInspector && (
          <IconButton label="Inspect workspace ports" onClick={onOpenInspector}>
            <PanelRight />
          </IconButton>
        )}
      </div>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 overflow-y-auto p-4 text-center">
        <Globe className="size-6 text-cream-muted" aria-hidden />
        <Text size="body" weight="medium" wrap>
          {origin}
        </Text>
        <Text
          className="max-w-sm"
          size="control"
          tone={error ? "removed" : "muted"}
          role={error ? "alert" : "status"}
          wrap
        >
          {error ??
            "Preview paused. Reconnect to open the server’s home page. Paths and form entries stay private."}
        </Text>
        <Button disabled={busy} onClick={onReconnect}>
          {busy ? "Checking terminal" : "Reconnect preview"}
        </Button>
      </div>
    </div>
  );
}
