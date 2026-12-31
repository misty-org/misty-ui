import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";

import { cn } from "../../class_names";
import { BackButton } from "../../controls/BackButton";
import { Button } from "../../controls/Button";
import { Pressable } from "../../controls/Pressable";
import { Badge } from "../../display/Badge";
import { RowItem } from "../../display/RowItem";
import { Text } from "../../display/Text";
import { Mark } from "../../icons/Mark";
import { OverflowFadeText } from "../../layout/OverflowFadeText";
import { RowGroup } from "../../layout/RowGroup";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  type DialogSize,
} from "../../overlays/Dialog";

export interface MigrationSourceItem {
  id: string;
  title: string;
  subtitle: string;
  /** Third-party brand mark id rendered via `Mark`. */
  mark?: string;
  /** Custom icon fallback when no brand mark applies. */
  icon?: ReactNode;
  /** Optional quiet badge at the row's end before the chevron (e.g. "3 found", "Local"). */
  badge?: string;
  disabled?: boolean;
}

export interface MigrationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Step 1 dialog title (e.g. "Import tasks"). */
  title: string;
  /** Optional Step 1 description under the title. */
  description?: string;
  /** Optional quiet badge beside the dialog title (e.g. active Space name). */
  contextBadge?: string;
  /** Platform sources listed in Step 1. */
  sources: readonly MigrationSourceItem[];
  /** Currently selected source id, or null to show the Step 1 source picker. */
  selectedSourceId: string | null;
  /** Called when selecting a source from Step 1, or passing null when navigating back. */
  onSelectSource: (sourceId: string | null) => void;
  /** Optional Step 2 title override (defaults to the selected source's title). */
  stepTitle?: string;
  /** Optional Step 2 description under the title. */
  stepDescription?: string;
  /** Optional context or status block rendered above the Step 1 source list. */
  pickerHeader?: ReactNode;
  /** Optional secondary content in the Step 1 footer's left slot (e.g. "Link tracker live instead"). */
  pickerFooterStart?: ReactNode;
  /** Step 2 body content (focused preview, selection, and options for the chosen source). */
  children?: ReactNode;
  /** Optional extra content in Step 2's footer left slot beside Back and Undo. */
  stepFooterStart?: ReactNode;
  /** Step 2 primary action label on the right (e.g. "Import", "Save"). */
  confirmLabel?: string;
  /** Disables the Step 2 primary action. */
  confirmDisabled?: boolean;
  /** True while an import or undo operation is running. */
  busy?: boolean;
  /** Called when clicking the Step 2 primary action. */
  onConfirm?: () => void;
  /** Optional batch Undo handler shown in Step 2's footer when an import can be rolled back. */
  onUndo?: () => void;
  /** Label for the batch Undo button. Defaults to "Undo import". */
  undoLabel?: string;
  /** Dialog width size. Defaults to "md". */
  size?: DialogSize;
  /** Hides the Step 2 primary confirm button (for example, on a completed summary step). */
  hideConfirm?: boolean;
  /** Label for the dismissal button (defaults to "Cancel", or "Done" when hideConfirm is true). */
  cancelLabel?: string;
  /** Whether clicking back from Step 2 is disabled. */
  disableBack?: boolean;
}

/**
 * Shared two-step modal shell for all Misty migration flows.
 * Step 1 presents a clean platform source picker list built on `RowGroup` and `RowItem` with
 * brand logos, concise subtitles, and chevrons. Step 2 presents the focused preview and import
 * view with Back, Cancel, optional batch Undo, and the primary Import/Save action on the right.
 */
export function MigrationDialog({
  open,
  onOpenChange,
  title,
  description,
  contextBadge,
  sources,
  selectedSourceId,
  onSelectSource,
  stepTitle,
  stepDescription,
  pickerHeader,
  pickerFooterStart,
  children,
  stepFooterStart,
  confirmLabel = "Import",
  confirmDisabled = false,
  busy = false,
  onConfirm,
  onUndo,
  undoLabel = "Undo import",
  size = "md",
  hideConfirm = false,
  cancelLabel,
  disableBack = false,
}: MigrationDialogProps) {
  const selectedSource = selectedSourceId
    ? sources.find((item) => item.id === selectedSourceId) ?? null
    : null;
  const inStepTwo = selectedSourceId !== null;
  const resolvedCancelLabel = cancelLabel ?? (hideConfirm ? "Done" : "Cancel");

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && busy) return;
        onOpenChange(next);
      }}
    >
      <DialogContent
        size={size}
        layout="scroll"
        data-slot="migration-dialog"
        data-step={inStepTwo ? "configure" : "pick"}
      >
        <DialogHeader>
          <div className="flex min-w-0 items-center gap-2">
            {inStepTwo ? (
              <BackButton
                disabled={busy || disableBack}
                onClick={() => onSelectSource(null)}
              />
            ) : null}
            {inStepTwo && selectedSource?.mark ? (
              <Mark of={selectedSource.mark} size={18} />
            ) : null}
            <DialogTitle className="min-w-0">
              {inStepTwo ? (stepTitle ?? selectedSource?.title ?? title) : title}
            </DialogTitle>
            {contextBadge ? <Badge>{contextBadge}</Badge> : null}
          </div>
          {inStepTwo ? (
            stepDescription ? (
              <DialogDescription>{stepDescription}</DialogDescription>
            ) : null
          ) : description ? (
            <DialogDescription>{description}</DialogDescription>
          ) : null}
        </DialogHeader>

        <DialogBody className="grid gap-3">
          {!inStepTwo ? (
            <>
              {pickerHeader}
              <RowGroup as="ul" data-slot="migration-source-list">
                {sources.map((source) => (
                  <RowItem
                    key={source.id}
                    as="li"
                    multiline
                    hover="row"
                    disabled={source.disabled}
                    className="p-0"
                    data-slot="migration-source-row"
                  >
                    <Pressable
                      disabled={source.disabled}
                      onClick={() => onSelectSource(source.id)}
                      className={cn(
                        "flex w-full min-w-0 items-center gap-2.5 rounded-(--ui-row-radius) px-(--ui-row-inset) py-1.5 text-left",
                      )}
                    >
                      <span
                        className="flex size-7 shrink-0 items-center justify-center rounded-full border border-edge-faint bg-charcoal-bg"
                        aria-hidden="true"
                      >
                        {source.mark ? (
                          <Mark of={source.mark} size={16} />
                        ) : (
                          source.icon ?? null
                        )}
                      </span>
                      <span className="grid min-w-0 flex-1 gap-0.5">
                        <OverflowFadeText className="text-control font-medium text-cream-bright">
                          {source.title}
                        </OverflowFadeText>
                        <OverflowFadeText className="text-meta text-cream-muted">
                          {source.subtitle}
                        </OverflowFadeText>
                      </span>
                      {source.badge ? (
                        <Text size="caption" tone="muted" className="shrink-0">
                          {source.badge}
                        </Text>
                      ) : null}
                      <ChevronRight
                        className="size-(--ui-icon-detail) shrink-0 text-cream-muted"
                        aria-hidden="true"
                      />
                    </Pressable>
                  </RowItem>
                ))}
              </RowGroup>
            </>
          ) : (
            children
          )}
        </DialogBody>

        {!inStepTwo ? (
          <DialogFooter start={pickerFooterStart}>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
          </DialogFooter>
        ) : (
          <DialogFooter
            start={
              <div className="flex items-center gap-2">
                {!disableBack ? (
                  <Button
                    variant="quiet"
                    disabled={busy}
                    onClick={() => onSelectSource(null)}
                  >
                    Back
                  </Button>
                ) : null}
                {onUndo ? (
                  <Button variant="quiet" disabled={busy} onClick={onUndo}>
                    {undoLabel}
                  </Button>
                ) : null}
                {stepFooterStart}
              </div>
            }
          >
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => onOpenChange(false)}
            >
              {resolvedCancelLabel}
            </Button>
            {!hideConfirm && onConfirm ? (
              <Button
                variant="primary"
                disabled={busy || confirmDisabled}
                onClick={onConfirm}
              >
                {confirmLabel}
              </Button>
            ) : null}
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
