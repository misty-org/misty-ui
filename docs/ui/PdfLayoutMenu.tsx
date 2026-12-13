// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback } from "react";
import { useT } from "../src/localize";
import { menuArrowKeys } from "../src/menu_keys";
import { LAYOUT_EXACT_COMMAND, LAYOUT_FLOWING_COMMAND } from "../src/pdf_commands";
import { pdfLayoutChipHooks, pdfLayoutChipSlice } from "../src/pdf_layout_chip";
import { usePopoverMenu } from "../src/popover_manager";
import { useScope, useSlice } from "../src/scope";

const ROWS = [
  { command: LAYOUT_FLOWING_COMMAND, label: "pdfLayoutMenu.flowing" },
  { command: LAYOUT_EXACT_COMMAND, label: "pdfLayoutMenu.exact" },
] as const;

/** `editor.html` line 2848: the PDF layout chip's menu, its checks from `pdfLayoutChipSlice` (`pdf_layout_chip.ts`). */
export function PdfLayoutMenu() {
  const { t } = useT();
  const scope = useScope();
  const menu = usePopoverMenu("pdfLayout");
  const rows = useSlice(pdfLayoutChipSlice, (s) => s.rows);
  const menuRef = menu.ref;
  const ref = useCallback(
    (element: HTMLDivElement | null) => {
      menuRef(element);
      if (element) menuArrowKeys(element, ".menu-item");
    },
    [menuRef],
  );
  return (
    <div id="pdfLayoutMenu" className="context-menu zoom-menu" role="menu" aria-label={t("pdfLayoutMenu.label")} {...menu} ref={ref}>
      {ROWS.map((row) => (
        <button
          key={row.command}
          type="button"
          className="menu-item"
          data-command={row.command}
          role="menuitemradio"
          aria-checked={rows[row.command]?.checked ?? false}
          disabled={rows[row.command]?.disabled ?? false}
          onClick={() => pdfLayoutChipHooks(scope).pick?.(row.command)}
        >
          <span className="menu-check" aria-hidden="true" />
          <span className="menu-item-label">{t(row.label)}</span>
        </button>
      ))}
    </div>
  );
}
