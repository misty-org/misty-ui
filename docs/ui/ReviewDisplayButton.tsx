// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { usePopoverTrigger } from "../src/popover_manager";
import { reviewDisplaySlice } from "../src/review_display";
import { useSlice } from "../src/scope";

/** The Review band's Display for review trigger (`editor.html`'s `#reviewDisplayBtn`), enabled and titled from
 *  `reviewDisplaySlice` (`review_display.ts`); it opens `ReviewDisplayMenu`. */
export function ReviewDisplayButton() {
  const { t } = useT();
  const trigger = usePopoverTrigger("reviewDisplay");
  const hasDoc = useSlice(reviewDisplaySlice, (state) => state.hasDoc);
  const reflected = useSlice(reviewDisplaySlice, (state) => state.mode !== null);
  // The authored title, through the catalogue when it has arrived: chrome
  // reflected at boot must not paint a raw key (chrome-raw-keys, SKILL §11).
  return (
    <button
      id="reviewDisplayBtn"
      data-command-family="review.displayMode."
      type="button"
      className="fmt"
      title={!reflected || hasDoc ? t("reviewDisplay.tip") : t("command.needsDocument")}
      aria-label={t("reviewDisplay.label")}
      aria-haspopup="menu"
      aria-controls="reviewDisplayMenu"
      disabled={!hasDoc}
      {...trigger}
    >
      <span className="ms" aria-hidden="true">
        preview
      </span>
    </button>
  );
}
