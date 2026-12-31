// SPDX-License-Identifier: Apache-2.0

import * as React from "react";
import { Button } from "../src/controls/Button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../src/overlays/Dialog";

export interface OfficeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  size?: "sm" | "md" | "lg" | "xl" | "form";
  children: React.ReactNode;
  /** Cancel / dismiss label (stands to the left of the positive action). */
  cancelLabel?: string;
  /** Positive primary action label (always on the right). */
  confirmLabel?: string;
  confirmVariant?: "primary" | "danger";
  confirmDisabled?: boolean;
  onConfirm?: () => void;
  /** Optional left-side footer actions (e.g. Reset, Delete). */
  footerStart?: React.ReactNode;
  /** Full custom footer override if needed. */
  footer?: React.ReactNode;
}

export function OfficeDialog({
  open,
  onOpenChange,
  title,
  description,
  size = "sm",
  children,
  cancelLabel = "Cancel",
  confirmLabel,
  confirmVariant = "primary",
  confirmDisabled = false,
  onConfirm,
  footerStart,
  footer,
}: OfficeDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size={size}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        <DialogBody>{children}</DialogBody>
        {footer !== undefined ? (
          footer
        ) : confirmLabel ? (
          <DialogFooter start={footerStart}>
            <Button variant="quiet" onClick={() => onOpenChange(false)}>
              {cancelLabel}
            </Button>
            <Button
              variant={confirmVariant}
              disabled={confirmDisabled}
              onClick={() => onConfirm?.()}
            >
              {confirmLabel}
            </Button>
          </DialogFooter>
        ) : (
          <DialogFooter start={footerStart}>
            <Button onClick={() => onOpenChange(false)}>Done</Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
