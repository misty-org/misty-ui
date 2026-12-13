// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
export interface ListGalleryDeps<P = unknown> {
  canApply(): boolean;
  closePopover(popover: P): void;
  apply(spec: string | undefined): void;
}

/** Gallery clicks and palette actions share one mutation route. */
export function wireListGallery<P>(menu: HTMLElement, popover: P, { canApply, closePopover, apply }: ListGalleryDeps<P>): void {
  menu.addEventListener("click", (event) => {
    const cell = (event.target as Element).closest<HTMLElement>("[data-spec]");
    if (!cell || !canApply()) return;
    closePopover(popover);
    apply(cell.dataset.spec);
  });
}
