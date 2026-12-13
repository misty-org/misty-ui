// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useElementRef, useSlice } from "../src/scope";
import { usePopoverTrigger } from "../src/popover_manager";
import { reviewMarginSlice } from "../src/editor_review_margin";

/** `editor.html` line 4613. */
export function ReviewSidebar() {
  const { t } = useT();
  const openCount = useSlice(reviewMarginSlice, (state) => state.openCount);
  return (
    <aside ref={useElementRef("reviewSidebar")} id="reviewSidebar" className="review-sidebar" hidden aria-label={t("viewport.commentsSuggestions.label")}>
      <div ref={useElementRef("reviewSidebarHeader")} id="reviewSidebarHeader" className="review-sidebar-header review-bar">
        <span className="review-sidebar-title">{t("reviewBar.comments")}</span>{" "}
        <span id="reviewOpenCount" className="review-count" hidden={!openCount}>{openCount}</span>{" "}
        <div className="review-filters" role="group" aria-label={t("reviewSidebarHeader.filterComments.label")}>
          <button ref={useElementRef("reviewFilterOpen")} type="button" className="review-filter" data-review-filter="open" aria-pressed="true">
            {t("reviewSidebarHeader.open")}
          </button>{" "}
          <button ref={useElementRef("reviewFilterResolved")} type="button" className="review-filter" data-review-filter="resolved" aria-pressed="false">
            {t("reviewSidebarHeader.resolved")}
          </button>{" "}
          <button ref={useElementRef("reviewFilterAll")} type="button" className="review-filter" data-review-filter="all" aria-pressed="false">
            {t("reviewSidebarHeader.all")}
          </button>
        </div>{" "}
        <button id="reviewMoreBtn" type="button" className="review-nav-button review-more" title={t("reviewBar.more.title")} aria-label={t("reviewBar.more.label")} aria-haspopup="menu" aria-controls="reviewMoreMenu" {...usePopoverTrigger("reviewMore")}>
          <span className="ms" aria-hidden="true">
            more_horiz
          </span>
        </button>
      </div>
      <div ref={useElementRef("reviewSidebarBody")} id="reviewSidebarBody" className="review-sidebar-body" />
    </aside>
  );
}
