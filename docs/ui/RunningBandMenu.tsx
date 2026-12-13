// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import type { MouseEvent } from "react";
import { headerFooterHooks, runningBandSlice } from "../src/editor_header_footer";
import { useT } from "../src/localize";
import { usePopoverMenu } from "../src/popover_manager";
import { useScope, useSlice } from "../src/scope";

const ALIGNS = [
  { align: "left", label: "runningBand.pageNumberLeft" },
  { align: "center", label: "runningBand.pageNumberCenter" },
  { align: "right", label: "runningBand.pageNumberRight" },
] as const;

/** `editor.html` line 2734: the band bar's Options menu, from `runningBandSlice` (`editor_header_footer.ts`). */
export function RunningBandMenu() {
  const { t } = useT();
  const scope = useScope();
  const menu = usePopoverMenu("runningBand");
  const bar = useSlice(runningBandSlice, (state) => state.bar);
  const choose = (item: string, align?: string) => (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    headerFooterHooks(scope).choose(item, align);
  };
  const keep = (event: MouseEvent<HTMLButtonElement>) => event.preventDefault();
  const removeDisabled = bar.removeReason ? true : undefined;
  return (
    <div id="runningBandMenu" className="context-menu" role="menu" aria-label={t("runningBand.options.label")} {...menu}>
      <button id="runningBandOddEven" type="button" role="menuitemcheckbox" aria-checked={bar.oddEven} className="menu-item" onMouseDown={keep} onClick={choose("oddEven")}>
        {t("runningBand.differentOddEven")}
      </button>
      <div className="menu-divider" />
      {ALIGNS.map((row) => (
        <button key={row.align} type="button" role="menuitem" className="menu-item" data-page-number-align={row.align} onMouseDown={keep} onClick={choose("align", row.align)}>
          {t(row.label)}
        </button>
      ))}
      <button id="runningBandPageOfTotal" type="button" role="menuitem" className="menu-item" onMouseDown={keep} onClick={choose("pageOfTotal")}>
        {t("runningBand.pageOfTotal")}
      </button>
      <button id="runningBandPageNumberHere" type="button" role="menuitem" className="menu-item" onMouseDown={keep} onClick={choose("pageNumberHere")}>
        {t("runningBand.pageNumberHere")}
      </button>
      <div className="menu-divider" />
      <button id="runningBandSettings" type="button" role="menuitem" className="menu-item" onMouseDown={keep} onClick={choose("settings")}>
        {t("runningBand.settings")}
      </button>
      <button
        id="runningBandRemoveHeader"
        type="button"
        role="menuitem"
        className="menu-item"
        hidden={bar.removeBand !== "header"}
        aria-disabled={removeDisabled}
        title={bar.link ? bar.removeReason : undefined}
        onMouseDown={keep}
        onClick={choose("removeHeader")}
      >
        {t("runningBand.removeHeader")}
      </button>
      <button
        id="runningBandRemoveFooter"
        type="button"
        role="menuitem"
        className="menu-item"
        hidden={bar.removeBand !== "footer"}
        aria-disabled={removeDisabled}
        title={bar.link ? bar.removeReason : undefined}
        onMouseDown={keep}
        onClick={choose("removeFooter")}
      >
        {t("runningBand.removeFooter")}
      </button>
    </div>
  );
}
