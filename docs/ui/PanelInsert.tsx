// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useRibbonPanel } from "../src/ribbon_tabs_wiring";

import { useT } from "../src/localize";
import { RibbonButton } from "./kit/RibbonControl";
import { BreaksButton } from "./InsertBreaksMenu";
import { ribbonFace } from "../src/control_state";
import { usePopoverTrigger } from "../src/popover_manager";

/** `editor.html` line 989. */
export function PanelInsert() {
  const ribbonPanel = useRibbonPanel("insert");
  const { t } = useT();
  const insertControlsTrigger = usePopoverTrigger("insertControls");
  return (
    <div id="panelInsert" className="ribbon-panel" data-panel="insert" role="tabpanel" aria-labelledby="tabInsert" {...ribbonPanel}>
      <div className="rgroup" data-group="insert-table" data-ribbon-pinned="">
        <div className="rgroup-ctl">
          <RibbonButton id="insertTableBtn" type="button" className="fmt fmt-big" title={t("panelInsert.insertTable.title")} aria-label={t("panelInsert.insertTable.label")} aria-haspopup="dialog" aria-controls="insertTableMenu" aria-expanded="false" disabled>
            <span className="ms" aria-hidden="true">
              table_chart
            </span>
            <span className="fmt-big-label">
              {t("insertTableBtn.table")}
            </span>
          </RibbonButton>
          <span className="rgroup-stack">
            <RibbonButton id="insertTableDialogBtn" type="button" className="fmt" title={t("panelInsert.insertTableDialog.title")} aria-label={t("panelInsert.insertTableDialog.label")} aria-haspopup="dialog" aria-controls="tableInsertDialog" disabled>
              <span className="ms" aria-hidden="true">
                grid_on
              </span>
            </RibbonButton>
            <RibbonButton id="textToTableBtn" type="button" className="fmt" title={t("panelInsert.textToTable.title")} aria-label={t("panelInsert.textToTable.label")} aria-haspopup="dialog" aria-controls="textToTableDialog" disabled>
              <span className="ms" aria-hidden="true">
                table_view
              </span>
            </RibbonButton>
          </span>
        </div>
        <span className="rgroup-label">
          {t("panelInsert.table")}
        </span>
      </div>
      <div className="rgroup" data-group="insert-breaks" data-ribbon-pinned="">
        <div className="rgroup-ctl">
          <BreaksButton id="insertBreaksBtn" popover="insertBreaks" menu="insertBreaksMenu" />
        </div>
        <span className="rgroup-label">
          {t("panelInsert.breaks")}
        </span>
      </div>
      <div className="rgroup" data-group="illustrations" data-ribbon-pinned="">
        <div className="rgroup-ctl">
          <RibbonButton id="insertPictureBtn" type="button" className="fmt fmt-big" title={t("panelInsert.insertPictureFromFile.title")} aria-label={t("panelInsert.insertPicture.label")} disabled>
            <span className="ms" aria-hidden="true">
              image
            </span>
            <span className="fmt-big-label">
              {t("insertPictureBtn.picture")}
            </span>
          </RibbonButton>
          <RibbonButton id="insertPictureUrlBtn" type="button" className="fmt" title={t("panelInsert.insertPictureFromUrl.title")} aria-label={t("panelInsert.insertPictureFromUrl.label")} aria-haspopup="dialog" aria-controls="pictureUrlDialog" disabled>
            <span className="ms" aria-hidden="true">
              add_link
            </span>
          </RibbonButton>
          <RibbonButton id="insertShapeBtn" type="button" className="fmt fmt-big" title={t("panelInsert.insertShape.title")} aria-label={t("panelInsert.insertShape.label")} aria-haspopup="menu" aria-expanded="false" aria-controls="shapeGalleryMenu" disabled>
            <span className="ms" aria-hidden="true">
              interests
            </span>
            <span className="fmt-big-label">
              {t("insertShapeBtn.shapes")}
            </span>
          </RibbonButton>
          <RibbonButton id="insertChartBtn" type="button" className="fmt fmt-big" title={t("panelInsert.insertChart.title")} aria-label={t("panelInsert.insertChart.title")} aria-haspopup="menu" disabled>
            <span className="ms" aria-hidden="true">
              bar_chart
            </span>
            <span className="fmt-big-label">
              {t("insertChartBtn.chart")}
            </span>
          </RibbonButton>
          <RibbonButton id="insertTextBoxBtn" type="button" className="fmt fmt-big" title={t("panelInsert.insertTextBox.title")} aria-label={t("panelInsert.insertTextBox.label")} disabled>
            <span className="ms" aria-hidden="true">
              text_fields
            </span>
            <span className="fmt-big-label">
              {t("insertTextBoxBtn.textBox")}
            </span>
          </RibbonButton>
        </div>
        <span className="rgroup-label">
          {t("panelInsert.illustrations")}
        </span>
      </div>
      <div className="rgroup" data-group="insert-links">
        <div className="rgroup-ctl">
          <RibbonButton id="insertLinkBtn" type="button" className="fmt" title={t("panelInsert.addEditLinkK.title")} aria-label={t("panelInsert.addEditLink.label")} disabled>
            <span className="ms" aria-hidden="true">
              link
            </span>
          </RibbonButton>
          <RibbonButton id="insertBookmarkBtn" type="button" className="fmt" title={t("panelInsert.createRenameGoBookmark.title")} aria-label={t("panelInsert.bookmark.label")} aria-haspopup="dialog" disabled>
            <span className="ms" aria-hidden="true">
              bookmark
            </span>
          </RibbonButton>
        </div>
        <span className="rgroup-label">
          {t("panelInsert.links")}
        </span>
      </div>
      <div className="rgroup" data-group="insert-comments">
        <div className="rgroup-ctl">
          <RibbonButton id="insertCommentBtn" type="button" className="fmt" title={t("panelReview.addCommentSelection.title")} aria-label={t("panelReview.addComment.label")} disabled>
            <span className="ms" aria-hidden="true">
              add_comment
            </span>
          </RibbonButton>
        </div>
        <span className="rgroup-label">
          {t("panelInsert.comments")}
        </span>
      </div>
      <div className="rgroup" data-group="insert-text">
        <div className="rgroup-ctl">
          <RibbonButton id="insertFieldBtn" type="button" className="fmt" title={t("panelInsert.insertFieldPageNumber.title")} aria-label={t("panelInsert.insertField.label")} aria-haspopup="dialog" disabled>
            <span className="ms" aria-hidden="true">
              data_object
            </span>
          </RibbonButton>
          <RibbonButton id="insertDropCapBtn" type="button" className="fmt" title={t("dropCap.name")} aria-label={t("dropCap.name")} aria-haspopup="dialog" aria-controls="dropCapDialog" disabled>
            <span className="ms" aria-hidden="true">
              format_size
            </span>
          </RibbonButton>
          <RibbonButton id="insertDateBtn" type="button" className="fmt" title={t("panelInsert.insertDateField.title")} aria-label={t("fieldList.date")} disabled>
            <span className="ms" aria-hidden="true">
              calendar_today
            </span>
          </RibbonButton>
        </div>
        <span className="rgroup-label">
          {t("panelInsert.text")}
        </span>
      </div>
      <div className="rgroup" data-group="insert-controls">
        <div className="rgroup-ctl">
          <button id="insertControlsBtn" type="button" className="fmt" title={t("panelInsert.contentControls.title")} aria-label={t("panelInsert.contentControls.label")} aria-haspopup="menu" aria-controls="insertControlsMenu" disabled {...ribbonFace("#insertControlsBtn")} {...insertControlsTrigger}>
            <span className="ms" aria-hidden="true">
              check_box
            </span>
          </button>
        </div>
        <span className="rgroup-label">
          {t("panelInsert.controls")}
        </span>
      </div>
      <div className="rgroup" data-group="insert-running">
        <div className="rgroup-ctl">
          <RibbonButton id="insertHeaderBtn" type="button" className="fmt" title={t("panelInsert.editPageHeader.title")} aria-label={t("panelInsert.editHeader.label")} disabled>
            <span className="ms" aria-hidden="true">
              vertical_align_top
            </span>
          </RibbonButton>
          <RibbonButton id="insertFooterBtn" type="button" className="fmt" title={t("panelInsert.editPageFooter.title")} aria-label={t("panelInsert.editFooter.label")} disabled>
            <span className="ms" aria-hidden="true">
              vertical_align_bottom
            </span>
          </RibbonButton>
          <RibbonButton id="insertPageNumberBtn" type="button" className="fmt" title={t("panelInsert.insertPageNumberField.title")} aria-label={t("fieldList.pageNumber")} disabled>
            <span className="ms" aria-hidden="true">
              tag
            </span>
          </RibbonButton>
          <RibbonButton id="insertFirstPageVariantBtn" type="button" className="fmt" title={t("panelInsert.differentFirstPageHeader.title")} aria-label={t("panelInsert.differentFirstPage.label")} aria-pressed="false" disabled>
            <span className="ms" aria-hidden="true">
              looks_one
            </span>
          </RibbonButton>
          <RibbonButton id="insertEvenOddVariantBtn" type="button" className="fmt" title={t("panelInsert.differentOddEvenPage.title")} aria-label={t("panelInsert.differentOddEvenPages.label")} aria-pressed="false" disabled>
            <span className="ms" aria-hidden="true">
              import_contacts
            </span>
          </RibbonButton>
          <RibbonButton id="headerFooterSettingsBtn" type="button" className="fmt" title={t("panelInsert.headerFooterSettings.title")} aria-label={t("panelInsert.headerFooterSettings.label")} aria-haspopup="dialog" disabled>
            <span className="ms" aria-hidden="true">
              tune
            </span>
          </RibbonButton>
        </div>
        <span className="rgroup-label">
          {t("panelInsert.headerAmpFooter")}
        </span>
      </div>
      <div className="rgroup" data-group="insert-symbols">
        <div className="rgroup-ctl">
          <RibbonButton id="insertSymbolBtn" type="button" className="fmt" title={t("panelInsert.insertSpecialCharacter.title")} aria-label={t("panelInsert.insertSymbol.label")} {...({ "aria-haspopup": "region" } as Record<string, string>)} aria-expanded="false" disabled>
            <span className="ms" aria-hidden="true">
              functions
            </span>
          </RibbonButton>
          <RibbonButton id="insertEmojiBtn" type="button" className="fmt" title={t("panelInsert.insertEmoji.title")} aria-label={t("panelInsert.insertEmoji.label")} {...({ "aria-haspopup": "region" } as Record<string, string>)} aria-expanded="false" disabled>
            <span className="ms" aria-hidden="true">
              mood
            </span>
          </RibbonButton>
          <RibbonButton id="insertNbspBtn" type="button" className="fmt" title={t("panelInsert.insertNbsp.title")} aria-label={t("panelInsert.insertNbsp.label")} disabled>
            <span className="ms" aria-hidden="true">
              space_bar
            </span>
          </RibbonButton>
        </div>
        <span className="rgroup-label">
          {t("panelInsert.symbols")}
        </span>
      </div>
    </div>
  );
}
