// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { HF_PAGE_NUMBER_ROWS, headerFooterHooks } from "../src/editor_header_footer";
import { useT } from "../src/localize";
import { usePopoverMenu } from "../src/popover_manager";
import { useScope } from "../src/scope";

/** `editor.html` line 2754: the Header & Footer tab's Page number menu (`editor_header_footer.ts`). */
export function HfPageNumberMenu() {
  const { t } = useT();
  const scope = useScope();
  const menu = usePopoverMenu("hfPageNumber");
  return (
    <div id="hfPageNumberMenu" className="context-menu" role="menu" aria-label={t("panelHeaderFooter.pageNumber.label")} {...menu}>
      {HF_PAGE_NUMBER_ROWS.map((row, at) => (
        <button
          key={row.command}
          type="button"
          className="menu-item"
          role="menuitem"
          data-command={row.command}
          onMouseDown={(event) => event.preventDefault()}
          onClick={(event) => {
            event.preventDefault();
            headerFooterHooks(scope).pageNumber(at);
          }}
        >
          {t(row.labelKey)}
        </button>
      ))}
    </div>
  );
}
