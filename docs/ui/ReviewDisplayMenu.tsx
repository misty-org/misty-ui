// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { runCommand } from "../src/control_state";
import { useT } from "../src/localize";
import { usePopoverMenu } from "../src/popover_manager";
import { DISPLAY_MODES, reviewDisplaySlice } from "../src/review_display";
import { useScope, useSlice } from "../src/scope";

/** `editor.html` line 2702: Review ▸ Display for review, its rows checked from `reviewDisplaySlice`
 *  (`review_display.ts`). */
export function ReviewDisplayMenu() {
  const { t } = useT();
  const scope = useScope();
  const menu = usePopoverMenu("reviewDisplay");
  const mode = useSlice(reviewDisplaySlice, (state) => state.mode);
  return (
    <div id="reviewDisplayMenu" className="context-menu" role="menu" aria-label={t("reviewDisplay.label")} {...menu}>
      {DISPLAY_MODES.map((row, at) => [
        at > 0 ? " " : null,
        <button
          key={row.mode}
          type="button"
          role="menuitemradio"
          aria-checked={mode === row.mode}
          className="menu-item review-display-row"
          data-display-mode={row.mode}
          data-command={row.command}
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => {
            e.preventDefault();
            runCommand(row.command, e.currentTarget, e.nativeEvent, scope);
          }}
        >
          <span className="menu-check" aria-hidden="true" />
          <span>{t(row.labelKey)}</span>
        </button>,
      ])}
    </div>
  );
}
