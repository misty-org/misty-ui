// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
import { reflectControl } from "./control_state";

export interface ReviewModeAccess {
  buttons?: Iterable<HTMLElement> | null;
  bannerEdit?: HTMLElement | null;
  readOnlyReason?: string | null;
}

/** Disables the review-mode buttons, with the reason, for a document the engine will not let anyone edit. */
export function reflectReviewModeAccess({ buttons, bannerEdit, readOnlyReason }: ReviewModeAccess): void {
  for (const button of buttons ?? []) reflectControl(button, { ariaDisabled: !!readOnlyReason, title: readOnlyReason || null });
  if (bannerEdit) bannerEdit.hidden = !!readOnlyReason;
}
