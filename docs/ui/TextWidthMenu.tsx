// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { usePopoverMenu } from "../src/popover_manager";
import { textWidthLocal, textWidthSlice } from "../src/reflow_chrome";
import { useScope, useSlice } from "../src/scope";

const ROWS = [
  { id: "narrow", label: "textWidth.narrow.row" },
  { id: "reading", label: "textWidth.reading.row" },
  { id: "fit", label: "textWidth.fit.row" },
  { id: "wide", label: "textWidth.wide.row" },
  { id: "full", label: "textWidth.full.row" },
] as const;

/** `editor.html` line 2511: View ▸ Text width, `reflow_chrome.ts`'s `textWidth` popover, its check from
 *  `textWidthSlice`. */
export function TextWidthMenu() {
  const { t } = useT();
  const scope = useScope();
  const menu = usePopoverMenu("textWidth");
  const checked = useSlice(textWidthSlice, (state) => state.checked) ?? "wide";
  return (
    <div id="textWidthMenu" className="context-menu spacing-menu" role="menu" aria-label={t("ui.textWidth.label")} {...menu}>
      <div className="menu-heading">{t("textWidthMenu.heading")}</div>
      {ROWS.map((row) => [
        " ",
        <button
          key={row.id}
          type="button"
          className="menu-item"
          data-text-width={row.id}
          role="menuitemradio"
          aria-checked={checked === row.id}
          onClick={() => textWidthLocal(scope).choose?.(row.id)}
        >
          <span className="menu-check" aria-hidden="true" />
          <span>{t(row.label)}</span>
        </button>,
      ])}
    </div>
  );
}
