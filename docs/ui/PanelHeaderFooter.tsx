// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import type { MouseEvent } from "react";
import { headerFooterHooks, runningBandSlice } from "../src/editor_header_footer";
import { useT } from "../src/localize";
import { usePopoverTrigger } from "../src/popover_manager";
import { useRibbonPanel } from "../src/ribbon_tabs_wiring";
import { useScope, useSlice } from "../src/scope";

/** `editor.html` line 1579: the contextual Header & Footer tab's panel, from `runningBandSlice`'s `tab`
 *  (`editor_header_footer.ts`), every control running the same function as the band bar. */
export function PanelHeaderFooter() {
  const { t } = useT();
  const scope = useScope();
  const tab = useSlice(runningBandSlice, (state) => state.tab);
  const pageNumber = usePopoverTrigger("hfPageNumber");
  const ribbonPanel = useRibbonPanel("headerFooter");
  const press = (control: string) => ({
    onMouseDown: (event: MouseEvent<HTMLButtonElement>) => event.preventDefault(),
    onClick: (event: MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      headerFooterHooks(scope).tab(control);
    },
  });
  const band = tab?.band ?? "header";
  const linkTitle = tab
    ? tab.linkReason || (band === "header" ? t("runningBand.linkHeaderTitle") : t("runningBand.linkFooterTitle"))
    : t("panelHeaderFooter.link.title");
  const removeTitle = tab
    ? tab.removeReason || (band === "header" ? t("headerFooter.removeHeader") : t("headerFooter.removeFooter"))
    : t("panelHeaderFooter.remove.title");
  return (
    <div id="panelHeaderFooter" className="ribbon-panel" data-panel="headerFooter" role="tabpanel" aria-labelledby="tabHeaderFooter" {...ribbonPanel}>
      <div className="rgroup" data-group="hf-band">
        <div className="rgroup-ctl">
          <button id="hfTabHeaderBtn" type="button" className="fmt fmt-big" data-command="insert.header" title={t("panelHeaderFooter.editHeader.title")} aria-label={t("panelHeaderFooter.editHeader.label")} aria-pressed={tab ? band === "header" : undefined} {...press("header")}>
            <span className="ms" aria-hidden="true">
              vertical_align_top
            </span>
            <span className="fmt-big-label">{t("panelHeaderFooter.header")}</span>
          </button>
          <button id="hfTabFooterBtn" type="button" className="fmt fmt-big" data-command="insert.footer" title={t("panelHeaderFooter.editFooter.title")} aria-label={t("panelHeaderFooter.editFooter.label")} aria-pressed={tab ? band === "footer" : undefined} {...press("footer")}>
            <span className="ms" aria-hidden="true">
              vertical_align_bottom
            </span>
            <span className="fmt-big-label">{t("panelHeaderFooter.footer")}</span>
          </button>
          <button id="hfTabRemoveBtn" type="button" className="fmt fmt-big" data-command={`layout.${band}.remove`} title={removeTitle} aria-label={t("panelHeaderFooter.remove.label")} disabled={!!tab?.removeReason} {...press("remove")}>
            <span className="ms" aria-hidden="true">
              delete
            </span>
            <span className="fmt-big-label">{t("panelHeaderFooter.removeShort")}</span>
          </button>
        </div>
        <span className="rgroup-label">{t("panelHeaderFooter.group")}</span>
      </div>
      <div className="rgroup" data-group="hf-insert">
        <div className="rgroup-ctl">
          <button id="hfTabPageNumberBtn" type="button" className="fmt fmt-big" title={t("panelHeaderFooter.pageNumber.title")} aria-label={t("panelHeaderFooter.pageNumber.label")} aria-haspopup="menu" aria-controls="hfPageNumberMenu" {...pageNumber}>
            <span className="ms" aria-hidden="true">
              tag
            </span>
            <span className="fmt-big-label">{t("panelHeaderFooter.pageNumberShort")}</span>
          </button>
          <button id="hfTabDateBtn" type="button" className="fmt" data-command="insert.field.date" title={t("panelHeaderFooter.date.title")} aria-label={t("panelHeaderFooter.date.label")} {...press("date")}>
            <span className="ms" aria-hidden="true">
              calendar_today
            </span>
          </button>
          <button id="hfTabFieldBtn" type="button" className="fmt" data-command="insert.field" title={t("panelHeaderFooter.field.title")} aria-label={t("panelHeaderFooter.field.label")} aria-haspopup="dialog" {...press("field")}>
            <span className="ms" aria-hidden="true">
              data_object
            </span>
          </button>
          <button id="hfTabPictureBtn" type="button" className="fmt" data-command="insert.image" title={t("panelHeaderFooter.picture.title")} aria-label={t("panelHeaderFooter.picture.label")} {...press("picture")}>
            <span className="ms" aria-hidden="true">
              image
            </span>
          </button>
        </div>
        <span className="rgroup-label">{t("panelHeaderFooter.insert")}</span>
      </div>
      <div className="rgroup" data-group="hf-options">
        <div className="rgroup-ctl">
          <button id="hfTabPositionBtn" type="button" className="fmt" data-command="layout.headerFooterSettings" title={t("panelHeaderFooter.position.title")} aria-label={t("panelHeaderFooter.position.label")} aria-haspopup="dialog" {...press("position")}>
            <span className="ms" aria-hidden="true">
              tune
            </span>
          </button>
          <button id="hfTabOddEvenBtn" type="button" className="fmt" data-command="layout.evenOddVariant" title={t("panelHeaderFooter.oddEven.title")} aria-label={t("panelHeaderFooter.oddEven.label")} aria-pressed={tab?.evenOdd ?? false} {...press("oddEven")}>
            <span className="ms" aria-hidden="true">
              import_contacts
            </span>
          </button>
          <button id="hfTabFirstPageBtn" type="button" className="fmt" data-command="layout.firstPageVariant" title={t("panelHeaderFooter.firstPage.title")} aria-label={t("panelHeaderFooter.firstPage.label")} aria-pressed={tab?.firstPage ?? false} {...press("firstPage")}>
            <span className="ms" aria-hidden="true">
              looks_one
            </span>
          </button>
          <button id="hfTabLinkBtn" type="button" className="fmt" data-command={`layout.${band}.linkToPrevious`} title={linkTitle} aria-label={t("panelHeaderFooter.link.label")} aria-pressed={tab?.linked ?? false} disabled={!!tab?.linkReason} {...press("link")}>
            <span className="ms" aria-hidden="true">
              link
            </span>
          </button>
        </div>
        <span className="rgroup-label">{t("panelHeaderFooter.options")}</span>
      </div>
      <div className="rgroup" data-group="hf-close">
        <div className="rgroup-ctl">
          <button id="hfTabCloseBtn" type="button" className="fmt fmt-big" title={t("panelHeaderFooter.close.title")} aria-label={t("panelHeaderFooter.close.label")} {...press("close")}>
            <span className="ms" aria-hidden="true">
              close
            </span>
            <span className="fmt-big-label">{t("panelHeaderFooter.closeShort")}</span>
          </button>
        </div>
        <span className="rgroup-label">{t("panelHeaderFooter.closeGroup")}</span>
      </div>
    </div>
  );
}
