// SPDX-License-Identifier: Apache-2.0

import { AlertTriangle, ShieldAlert, X } from "lucide-react";
import { Button } from "../../src/controls/Button";
import { OfficeDialog } from "../../office-chrome";
import { sheetsUiSlice } from "../src/sheetsUiStore";

function BannerRow({
  message,
  actionLabel,
  secondaryLabel,
  onAction,
  onSecondary,
  onDismiss,
}: {
  message: string;
  actionLabel?: string;
  secondaryLabel?: string;
  onAction?: () => void;
  onSecondary?: () => void;
  onDismiss?: () => void;
}) {
  return (
    <div
      className="flex items-center gap-2 border-b border-[var(--misty-theme-border)] bg-[var(--misty-theme-card)] px-3 py-1.5 text-xs text-[var(--misty-theme-text)]"
      role="status"
    >
      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[var(--misty-theme-text-muted)]" strokeWidth={1.75} />
      <span className="min-w-0 flex-1 truncate">{message}</span>
      {actionLabel && onAction ? (
        <Button size="sm" variant="primary" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
      {secondaryLabel && onSecondary ? (
        <Button size="sm" variant="secondary" onClick={onSecondary}>
          {secondaryLabel}
        </Button>
      ) : null}
      {onDismiss ? (
        <button
          type="button"
          className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--misty-theme-text-muted)] hover:bg-[var(--misty-theme-hover)] hover:text-[var(--misty-theme-text)]"
          aria-label="Dismiss"
          onClick={onDismiss}
        >
          <X className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      ) : null}
    </div>
  );
}

export function SheetsBanners() {
  const macroBar = sheetsUiSlice.use((s) => s.macroBar);
  const cfBar = sheetsUiSlice.use((s) => s.cfBar);
  const netBar = sheetsUiSlice.use((s) => s.netBar);
  const keepWaiting = sheetsUiSlice.use((s) => s.keepWaiting);
  const netNotice = sheetsUiSlice.use((s) => s.netNotice);

  return (
    <>
      {macroBar ? <BannerRow {...macroBar} /> : null}
      {cfBar ? <BannerRow {...cfBar} /> : null}
      {netBar ? <BannerRow {...netBar} /> : null}
      {keepWaiting ? (
        <BannerRow
          message={keepWaiting.label}
          actionLabel="Keep waiting"
          onAction={keepWaiting.onAgain}
        />
      ) : null}
      {netNotice ? (
        <OfficeDialog
          open
          title={netNotice.title || "Security Notice"}
          onOpenChange={(open) => {
            if (!open) netNotice.onDisable();
          }}
          size="md"
          footer={
            <>
              <Button size="sm" variant="secondary" onClick={netNotice.onDisable}>
                Disable
              </Button>
              <Button size="sm" variant="primary" onClick={netNotice.onEnable}>
                Enable
              </Button>
            </>
          }
        >
          <div className="space-y-2 text-xs text-[var(--misty-theme-text)]">
            <div className="flex items-start gap-2">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--misty-theme-text-muted)]" strokeWidth={1.75} />
              <p className="leading-relaxed">
                This workbook wants to contact{" "}
                <strong className="font-semibold">{netNotice.site}</strong>.
              </p>
            </div>
            {netNotice.who ? (
              <p className="text-[var(--misty-theme-text-muted)]">{netNotice.who}</p>
            ) : null}
            {netNotice.detail ? (
              <p className="rounded border border-[var(--misty-theme-border)] bg-[var(--misty-theme-card)] px-2.5 py-2 text-[var(--misty-theme-text-muted)]">
                {netNotice.detail}
              </p>
            ) : null}
          </div>
        </OfficeDialog>
      ) : null}
    </>
  );
}
