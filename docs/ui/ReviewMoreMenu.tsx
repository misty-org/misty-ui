// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import type { MouseEvent } from "react";
import { useT } from "../src/localize";
import { useElementRef } from "../src/scope";
import { usePopover, usePopoverMenu } from "../src/popover_manager";

/** `editor.html` line 2659. */
export function ReviewMoreMenu() {
  const { t } = useT();
  const menu = usePopoverMenu("reviewMore");
  const more = usePopover("reviewMore");
  // A row closes the menu before it acts (capture phase, ahead of the row's own
  // handler), so the menu is never left open over the place the action lands.
  const closeOnRow = (event: MouseEvent<HTMLDivElement>) => {
    const row = (event.target as Element).closest<HTMLButtonElement>(".menu-item");
    if (row && !row.disabled) more.hide();
  };
  return (
    <div id="reviewMoreMenu" className="context-menu review-more-menu" role="menu" aria-label={t("reviewBar.more.label")} {...menu} onClickCapture={closeOnRow}>
      <button ref={useElementRef("reviewPrevious")} id="reviewPrevious" type="button" role="menuitem" className="menu-item" title={t("reviewSidebarHeader.previousCommentChange.title")} aria-label={t("reviewSidebarHeader.previousCommentChange.label")}>
        <span className="ms" aria-hidden="true">
          arrow_upward
        </span>
        <span>{t("reviewBar.previous")}</span>
      </button>
      <button ref={useElementRef("reviewNext")} id="reviewNext" type="button" role="menuitem" className="menu-item" title={t("reviewSidebarHeader.nextCommentChange.title")} aria-label={t("reviewSidebarHeader.nextCommentChange.label")}>
        <span className="ms" aria-hidden="true">
          arrow_downward
        </span>
        <span>{t("reviewBar.next")}</span>
      </button>
      <div ref={useElementRef("reviewBulkActions")} id="reviewBulkActions" className="review-bulk-actions" role="group" aria-label={t("reviewSidebarHeader.bulkDecisions.label")} hidden>
        <div className="menu-divider" />
        <button ref={useElementRef("reviewAcceptAll")} id="reviewAcceptAll" type="button" role="menuitem" className="menu-item" title={t("reviewBulkActions.acceptAllChanges.title")}>
          <span className="ms" aria-hidden="true">
            done_all
          </span>
          <span>{t("reviewBulkActions.acceptAll")}</span>
        </button>
        <button ref={useElementRef("reviewRejectAll")} id="reviewRejectAll" type="button" role="menuitem" className="menu-item" title={t("reviewBulkActions.rejectAllChanges.title")}>
          <span className="ms" aria-hidden="true">
            remove_done
          </span>
          <span>{t("reviewBulkActions.rejectAll")}</span>
        </button>
      </div>
      <div className="menu-divider" />
      <button ref={useElementRef("reviewClose")} id="reviewClose" type="button" role="menuitem" className="menu-item review-sidebar-close" title={t("reviewSidebarHeader.closeCommentsSuggestions.title")} aria-label={t("reviewSidebarHeader.closeCommentsSuggestions.label")}>
        <span className="ms" aria-hidden="true">
          close
        </span>
        <span>{t("reviewBar.close")}</span>
      </button>
    </div>
  );
}
