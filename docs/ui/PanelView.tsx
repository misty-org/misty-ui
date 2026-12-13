// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useRibbonPanel } from "../src/ribbon_tabs_wiring";

import { useT } from "../src/localize";
import { RibbonButton } from "./kit/RibbonControl";
import { VersionHistoryEntry } from "./VersionPanel";
import { TextWidthButton } from "./TextWidthButton";

/** `editor.html` line 1379. */
export function PanelView() {
  const ribbonPanel = useRibbonPanel("view");
  const { t } = useT();
  return (
    <div id="panelView" className="ribbon-panel" data-panel="view" role="tabpanel" aria-labelledby="tabView" {...ribbonPanel}>
      <div className="rgroup">
        <div className="rgroup-ctl">
          <RibbonButton id="viewOutlineBtn" type="button" className="fmt" title={t("panelView.toggleOutline.title")} aria-label={t("panelView.toggleOutline.label")} aria-pressed="false" disabled>
            <span className="ms" aria-hidden="true">
              toc
            </span>
          </RibbonButton>
          <RibbonButton id="reviewBtn" type="button" className="fmt" title={t("panelView.toggleCommentsSuggestions.title")} aria-label={t("panelView.toggleCommentsSuggestions.label")} aria-pressed="false" disabled>
            <span className="ms" aria-hidden="true">
              rate_review
            </span>
          </RibbonButton>
          <VersionHistoryEntry id="viewVersionsBtn" className="fmt" titleKey="panelView.versionHistory.title" labelKey="panelView.versionHistory.label" />
          <RibbonButton id="viewReflowBtn" type="button" className="fmt" title={t("panelView.reflow.title")} aria-label={t("panelView.reflow.label")} aria-pressed="false" disabled>
            <span className="ms" aria-hidden="true">
              wrap_text
            </span>
          </RibbonButton>
          <span className="rgroup-mini-divider" aria-hidden="true" />
          <TextWidthButton />
        </div>
        <span className="rgroup-label">
          {t("panelView.show")}
        </span>
      </div>
      <div className="rgroup">
        <div className="rgroup-ctl">
          <RibbonButton data-zoom-action="out" id="viewZoomOut" type="button" className="fmt" title={t("panelView.zoomOut.title")} aria-label={t("panelView.zoomOut.label")} disabled>
            <span className="ms" aria-hidden="true">
              remove
            </span>
          </RibbonButton>
          <RibbonButton data-zoom-action="in" id="viewZoomIn" type="button" className="fmt" title={t("panelView.zoom.title")} aria-label={t("panelView.zoom.label")} disabled>
            <span className="ms" aria-hidden="true">
              add
            </span>
          </RibbonButton>
          <span className="rgroup-mini-divider" aria-hidden="true" />
          <RibbonButton data-zoom-action="fit-width" id="viewFitWidth" type="button" className="fmt" title={t("panelView.fitWidth.title")} aria-label={t("panelView.fitWidth.label")} aria-pressed="false" disabled>
            <span className="ms" aria-hidden="true">
              fit_width
            </span>
          </RibbonButton>
          <RibbonButton data-zoom-action="fit-page" id="viewFitPage" type="button" className="fmt" title={t("panelView.fitPage.title")} aria-label={t("panelView.fitPage.label")} aria-pressed="false" disabled>
            <span className="ms" aria-hidden="true">
              fit_page
            </span>
          </RibbonButton>
          <RibbonButton data-zoom-action="actual" id="viewZoomActual" type="button" className="fmt fmt-num" title={t("panelView.actualSize.title")} aria-label={t("panelView.actualSize.label")} aria-pressed="false" disabled>
            <span>
              {t("panelView.zoom100")}
            </span>
          </RibbonButton>
        </div>
        <span className="rgroup-label">
          {t("panelView.zoom")}
        </span>
      </div>
      <div className="rgroup">
        <div className="rgroup-ctl">
          <RibbonButton id="pageSetupBtn" type="button" className="fmt" title={t("panelView.pageSetupSizeMargins.title")} aria-label={t("panelView.pageSetup.label")} aria-haspopup="dialog" aria-expanded="false" disabled>
            <span className="ms" aria-hidden="true">
              draft
            </span>
          </RibbonButton>
        </div>
        <span className="rgroup-label">
          {t("panelView.pageSetup")}
        </span>
      </div>
    </div>
  );
}
