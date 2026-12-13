// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { RibbonButton } from "./kit/RibbonControl";

import { useRibbonPanel } from "../src/ribbon_tabs_wiring";

import { BreaksButton } from "./InsertBreaksMenu";
/** `editor.html` line 1157. */
export function PanelLayout() {
  const { t } = useT();
  const ribbonPanel = useRibbonPanel("layout");
  return (
    <div id="panelLayout" className="ribbon-panel" data-panel="layout" role="tabpanel" aria-labelledby="tabLayout" {...ribbonPanel}>
      <div className="rgroup" data-group="page-setup" data-ribbon-pinned="">
        <div className="rgroup-ctl">
          <RibbonButton id="layoutMarginsBtn" type="button" className="fmt fmt-big" title={t("panelLayout.pageMargins.title")} aria-label={t("panelLayout.pageMargins.label")} aria-haspopup="dialog" disabled>
            <span className="ms" aria-hidden="true">
              border_outer
            </span>
            <span className="fmt-big-label">
              {t("layoutMarginsBtn.margins")}
            </span>
          </RibbonButton>
          <RibbonButton id="layoutOrientationBtn" type="button" className="fmt fmt-big" title={t("panelLayout.pageOrientation.title")} aria-label={t("panelLayout.pageOrientation.label")} aria-haspopup="dialog" disabled>
            <span className="ms" aria-hidden="true">
              stay_current_portrait
            </span>
            <span className="fmt-big-label">
              {t("layoutOrientationBtn.orientation")}
            </span>
          </RibbonButton>
          <RibbonButton id="layoutSizeBtn" type="button" className="fmt fmt-big" title={t("panelLayout.pageSize.title")} aria-label={t("panelLayout.pageSize.label")} aria-haspopup="dialog" disabled>
            <span className="ms" aria-hidden="true">
              straighten
            </span>
            <span className="fmt-big-label">
              {t("layoutSizeBtn.size")}
            </span>
          </RibbonButton>
          <RibbonButton id="layoutColumnsBtn" type="button" className="fmt fmt-big" title={t("panelLayout.textColumns.title")} aria-label={t("panelLayout.textColumns.label")} aria-haspopup="dialog" disabled>
            <span className="ms" aria-hidden="true">
              view_column
            </span>
            <span className="fmt-big-label">
              {t("layoutColumnsBtn.columns")}
            </span>
          </RibbonButton>
          <RibbonButton id="lineNumbersBtn" type="button" className="fmt" title={t("panelLayout.lineNumbers.title")} aria-label={t("panelLayout.lineNumbers.label")} aria-haspopup="menu" aria-expanded="false" aria-controls="lineNumbersMenu" disabled>
            <span className="ms" aria-hidden="true">
              format_list_numbered
            </span>
          </RibbonButton>
          <BreaksButton id="layoutBreaksBtn" popover="layoutBreaks" menu="layoutBreaksMenu" />
          <RibbonButton id="watermarkBtn" type="button" className="fmt" title={t("panelLayout.watermark.title")} aria-label={t("panelLayout.watermark.label")} aria-haspopup="dialog" disabled>
            <span className="ms" aria-hidden="true">
              branding_watermark
            </span>
          </RibbonButton>
          <RibbonButton id="pageBordersBtn" type="button" className="fmt" title={t("panelLayout.pageBorders.title")} aria-label={t("panelLayout.pageBorders.label")} aria-haspopup="dialog" disabled>
            <span className="ms" aria-hidden="true">
              border_style
            </span>
          </RibbonButton>
        </div>
        <span className="rgroup-label">
          {t("panelLayout.pageSetup")}
        </span>
      </div>
      <div className="rgroup" data-group="layout-paragraph">
        <div className="rgroup-ctl">
          <RibbonButton id="layoutIndentDecBtn" type="button" className="fmt" title={t("panelLayout.decreaseIndentTab.title")} aria-label={t("panelLayout.decreaseIndent.label")} disabled>
            <span className="ms" aria-hidden="true">
              format_indent_decrease
            </span>
          </RibbonButton>
          <RibbonButton id="layoutIndentIncBtn" type="button" className="fmt" title={t("panelLayout.increaseIndentTab.title")} aria-label={t("panelLayout.increaseIndent.label")} disabled>
            <span className="ms" aria-hidden="true">
              format_indent_increase
            </span>
          </RibbonButton>
          <span className="rgroup-mini-divider" aria-hidden="true" />
          <RibbonButton id="layoutIndentFieldsBtn" type="button" className="fmt fmt-big" title={t("panelLayout.exactLeftRightSpecial.title")} aria-label={t("panelLayout.indentationFields.label")} aria-controls="paragraphPropertiesPanel" disabled>
            <span className="ms" aria-hidden="true">
              format_indent_increase
            </span>
            <span className="fmt-big-label">
              {t("layoutIndentFieldsBtn.indent")}
            </span>
          </RibbonButton>
          <RibbonButton id="layoutSpacingFieldsBtn" type="button" className="fmt fmt-big" title={t("panelLayout.lineSpacingSpaceBefore.title")} aria-label={t("panelLayout.spacingFields.label")} aria-controls="paragraphPropertiesPanel" disabled>
            <span className="ms" aria-hidden="true">
              format_line_spacing
            </span>
            <span className="fmt-big-label">
              {t("layoutSpacingFieldsBtn.spacing")}
            </span>
          </RibbonButton>
        </div>
        <span className="rgroup-label">
          {t("panelLayout.paragraph")}
        </span>
      </div>
      <div className="rgroup" data-group="arrange">
        <div className="rgroup-ctl">
          <RibbonButton id="layoutWrapBtn" type="button" className="fmt fmt-big" title={t("panelLayout.howTextWrapsAround.title")} aria-label={t("panelLayout.wrapText.label")} disabled>
            <span className="ms" aria-hidden="true">
              wrap_text
            </span>
            <span className="fmt-big-label">
              {t("layoutWrapBtn.wrapText")}
            </span>
          </RibbonButton>
          <RibbonButton id="layoutPositionBtn" type="button" className="fmt fmt-big" title={t("panelLayout.exactPositionSizeSelected.title")} aria-label={t("panelLayout.objectPosition.label")} disabled>
            <span className="ms" aria-hidden="true">
              open_with
            </span>
            <span className="fmt-big-label">
              {t("layoutPositionBtn.position")}
            </span>
          </RibbonButton>
          <RibbonButton id="layoutBringForwardBtn" type="button" className="fmt fmt-big" title={t("panelLayout.bringSelectedForward.title")} aria-label={t("panelLayout.bringForward.label")} disabled>
            <span className="ms" aria-hidden="true">
              flip_to_front
            </span>
            <span className="fmt-big-label">
              {t("layoutBringForwardBtn.bringForward")}
            </span>
          </RibbonButton>
          <RibbonButton id="layoutSendBackwardBtn" type="button" className="fmt fmt-big" title={t("panelLayout.sendSelectedBackward.title")} aria-label={t("panelLayout.sendBackward.label")} disabled>
            <span className="ms" aria-hidden="true">
              flip_to_back
            </span>
            <span className="fmt-big-label">
              {t("layoutSendBackwardBtn.sendBackward")}
            </span>
          </RibbonButton>
          <span className="rgroup-mini-divider" aria-hidden="true" />
          <RibbonButton id="layoutGroupBtn" type="button" className="fmt fmt-big" title={t("panelLayout.groupSelectedObjects.title")} aria-label={t("panelLayout.group.label")} disabled>
            <span className="ms" aria-hidden="true">
              workspaces
            </span>
            <span className="fmt-big-label">
              {t("layoutGroupBtn.group")}
            </span>
          </RibbonButton>
          <RibbonButton id="layoutUngroupBtn" type="button" className="fmt fmt-big" title={t("panelLayout.ungroupSelectedGroup.title")} aria-label={t("panelLayout.ungroup.label")} disabled>
            <span className="ms" aria-hidden="true">
              workspaces_outline
            </span>
            <span className="fmt-big-label">
              {t("layoutUngroupBtn.ungroup")}
            </span>
          </RibbonButton>
          <RibbonButton id="layoutRotateBtn" type="button" className="fmt fmt-big" title={t("panelLayout.rotateSelectedRight.title")} aria-label={t("panelLayout.rotate.label")} disabled>
            <span className="ms" aria-hidden="true">
              rotate_right
            </span>
            <span className="fmt-big-label">
              {t("layoutRotateBtn.rotate")}
            </span>
          </RibbonButton>
        </div>
        <span className="rgroup-label">
          {t("panelLayout.arrange")}
        </span>
      </div>
    </div>
  );
}
