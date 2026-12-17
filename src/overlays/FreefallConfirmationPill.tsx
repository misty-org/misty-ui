import { ShieldAlert } from "lucide-react";
import * as React from "react";

import { cn } from "../class_names";
import { Button } from "../controls/Button";
import { Text } from "../display/Text";

export interface FreefallConfirmationRequest {
  id: string;
  summary: string;
  reason: string;
  /** Epoch milliseconds when this confirmation expires (default Deny). */
  expiresAtMs: number;
}

export interface FreefallConfirmationPillProps {
  request: FreefallConfirmationRequest;
  onConfirm: (id: string) => void;
  onCancel: (id: string) => void;
  className?: string;
}

/**
 * Freefall confirmation countdown pill: pauses before risky actions (send, delete, purchase,
 * password) with explicit `Cancel` and `Now` actions and automatic deny on countdown expiry.
 *
 * ```tsx
 * <FreefallConfirmationPill
 *   request={{ id: "1", summary: "Press cmd+delete", reason: "Delete shortcut.", expiresAtMs: Date.now() + 30000 }}
 *   onConfirm={approve}
 *   onCancel={deny}
 * />
 * ```
 */
export function FreefallConfirmationPill({
  request,
  onConfirm,
  onCancel,
  className,
}: FreefallConfirmationPillProps) {
  const [remainingSec, setRemainingSec] = React.useState(() =>
    Math.max(0, Math.ceil((request.expiresAtMs - Date.now()) / 1000)),
  );

  React.useEffect(() => {
    const update = () =>
      setRemainingSec(Math.max(0, Math.ceil((request.expiresAtMs - Date.now()) / 1000)));
    update();
    const timer = window.setInterval(update, 250);
    return () => window.clearInterval(timer);
  }, [request.expiresAtMs]);

  return (
    <div
      data-slot="freefall-confirmation-pill"
      role="alertdialog"
      aria-label={`Confirm ${request.summary}`}
      className={cn(
        "flex items-center justify-between gap-3 rounded-xl border border-tone-amber/45 bg-charcoal-workspace/95 px-3 py-2.5 backdrop-blur-md",
        className,
      )}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <ShieldAlert className="mt-0.5 size-4 shrink-0 text-tone-amber" aria-hidden />
        <div className="min-w-0">
          <Text bare size="control" className="truncate font-medium text-cream-bright">
            {request.summary}
            <span className="ml-1.5 font-normal text-cream-muted">({remainingSec} s)</span>
          </Text>
          <Text bare size="caption" tone="muted" className="line-clamp-2">
            {request.reason}
          </Text>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <Button variant="quiet" onClick={() => onCancel(request.id)}>
          Cancel
        </Button>
        <Button variant="danger" onClick={() => onConfirm(request.id)}>
          Now
        </Button>
      </div>
    </div>
  );
}
