// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { RibbonButton } from "./kit/RibbonControl";
import { controlProps, ribbonFace, useControl } from "../src/control_state";
import { usePopoverTrigger } from "../src/popover_manager";

import { useRibbonPanel } from "../src/ribbon_tabs_wiring";

/** `editor.html` line 1220. */
export function PanelReferences() {
  const { t } = useT();
  const ribbonPanel = useRibbonPanel("references");
  const notesTrigger = usePopoverTrigger("refNotes");
  const notes = controlProps(useControl("popover:refNotes:button").state, { title: t("notes.menu.title") });
  return (
    <div id="panelReferences" className="ribbon-panel" data-panel="references" role="tabpanel" aria-labelledby="tabReferences" {...ribbonPanel}>
      <div className="rgroup" data-group="ref-navigation" data-ribbon-pinned="">
        <div className="rgroup-ctl">
          <RibbonButton id="refTocBtn" type="button" className="fmt fmt-big" title={t("toc.description")} aria-label={t("panelReferences.tableContents.label")} aria-haspopup="dialog" aria-controls="tocDialog" disabled>
            <span className="ms" aria-hidden="true">
              toc
            </span>
            <span className="fmt-big-label">
              {t("refTocBtn.contents")}
            </span>
          </RibbonButton>
          <RibbonButton id="refTocRemoveBtn" type="button" className="fmt" title={t("panelReferences.removeToc.title")} aria-label={t("panelReferences.removeToc.label")} disabled>
            <span className="ms" aria-hidden="true">
              playlist_remove
            </span>
          </RibbonButton>
          <RibbonButton id="refAddTextBtn" type="button" className="fmt" title={t("panelReferences.addText.title")} aria-label={t("panelReferences.addText.label")} aria-haspopup="menu" aria-controls="refAddTextMenu" aria-expanded="false" disabled>
            <span className="ms" aria-hidden="true">
              playlist_add
            </span>
          </RibbonButton>
          <RibbonButton id="refGoToHeadingBtn" type="button" className="fmt fmt-big" title={t("panelReferences.goToTheHeadingThisEntryNames.title")} aria-label={t("panelReferences.goToHeading.label")} disabled>
            <span className="ms" aria-hidden="true">
              my_location
            </span>
            <span className="fmt-big-label">
              {t("refGoToHeadingBtn.goTo")}
            </span>
          </RibbonButton>
          <RibbonButton id="refBookmarkBtn" type="button" className="fmt fmt-big" title={t("panelReferences.createRenameGoBookmark.title")} aria-label={t("panelReferences.bookmark.label")} aria-haspopup="dialog" disabled>
            <span className="ms" aria-hidden="true">
              bookmark
            </span>
            <span className="fmt-big-label">
              {t("refBookmarkBtn.bookmarks")}
            </span>
          </RibbonButton>
        </div>
        <span className="rgroup-label">
          {t("panelReferences.navigation")}
        </span>
      </div>
      <div className="rgroup" data-group="ref-notes" data-ribbon-pinned="">
        <div className="rgroup-ctl">
          <RibbonButton id="refFootnoteBtn" type="button" className="fmt fmt-big" title={t("panelReferences.insertFootnote.title")} aria-label={t("panelReferences.footnote.label")} disabled>
            <span className="ms" aria-hidden="true">
              superscript
            </span>
            <span className="fmt-big-label">
              {t("refFootnoteBtn.footnote")}
            </span>
          </RibbonButton>
          <RibbonButton id="refEndnoteBtn" type="button" className="fmt fmt-big" title={t("panelReferences.insertEndnote.title")} aria-label={t("panelReferences.endnote.label")} disabled>
            <span className="ms" aria-hidden="true">
              menu_book
            </span>
            <span className="fmt-big-label">
              {t("refEndnoteBtn.endnote")}
            </span>
          </RibbonButton>
          <button id="refNotesMenuBtn" type="button" className="fmt" aria-label={t("notes.menu.label")} aria-haspopup="menu" aria-controls="refNotesMenu" {...ribbonFace("#refNotesMenuBtn")} {...notesTrigger} title={notes.title} disabled={notes.disabled ?? true}>
            <span className="ms" aria-hidden="true">
              expand_circle_down
            </span>
          </button>
        </div>
        <span className="rgroup-label">
          {t("panelReferences.notes")}
        </span>
      </div>
      <div className="rgroup" data-group="ref-captions" data-ribbon-pinned="">
        <div className="rgroup-ctl">
          <RibbonButton id="refCaptionBtn" type="button" className="fmt fmt-big" title={t("panelReferences.insertCaption.title")} aria-label={t("panelReferences.insertCaption.label")} aria-haspopup="dialog" aria-controls="captionDialog" disabled>
            <span className="ms" aria-hidden="true">
              closed_caption
            </span>
            <span className="fmt-big-label">
              {t("tablePropertiesPanel.caption")}
            </span>
          </RibbonButton>
          <RibbonButton id="refCrossRefBtn" type="button" className="fmt fmt-big" title={t("panelReferences.insertCrossReference.title")} aria-label={t("panelReferences.crossReference.label")} aria-haspopup="dialog" aria-controls="crossRefDialog" disabled>
            <span className="ms" aria-hidden="true">
              swap_calls
            </span>
            <span className="fmt-big-label">
              {t("refCrossRefBtn.crossReference")}
            </span>
          </RibbonButton>
          <RibbonButton id="refTableOfFiguresBtn" type="button" className="fmt" title={t("panelReferences.tableOfFigures.title")} aria-label={t("panelReferences.tableOfFigures.label")} aria-haspopup="dialog" aria-controls="tocDialog" disabled>
            <span className="ms" aria-hidden="true">
              photo_library
            </span>
          </RibbonButton>
          <RibbonButton id="refUpdateCaptionsBtn" type="button" className="fmt fmt-big" title={t("panelReferences.updateCaptionNumbers.title")} aria-label={t("panelReferences.updateCaptionNumbers.label")} disabled>
            <span className="ms" aria-hidden="true">
              format_list_numbered
            </span>
            <span className="fmt-big-label">
              {t("panelReferences.renumber")}
            </span>
          </RibbonButton>
        </div>
        <span className="rgroup-label">
          {t("panelReferences.captions")}
        </span>
      </div>
      <div className="rgroup" data-group="ref-fields">
        <div className="rgroup-ctl">
          <RibbonButton id="refFieldBtn" type="button" className="fmt fmt-big" title={t("panelReferences.insertFieldPageNumber.title")} aria-label={t("panelReferences.insertField.label")} aria-haspopup="dialog" disabled>
            <span className="ms" aria-hidden="true">
              data_object
            </span>
            <span className="fmt-big-label">
              {t("refFieldBtn.insertField")}
            </span>
          </RibbonButton>
          <RibbonButton id="refUpdateFieldsBtn" type="button" className="fmt fmt-big" title={t("toc.update.description")} aria-label={t("toc.update.title")} aria-haspopup="dialog" aria-controls="tocUpdateDialog" disabled>
            <span className="ms" aria-hidden="true">
              refresh
            </span>
            <span className="fmt-big-label">
              {t("refUpdateFieldsBtn.updateTable")}
            </span>
          </RibbonButton>
        </div>
        <span className="rgroup-label">
          {t("panelReferences.fields")}
        </span>
      </div>
    </div>
  );
}
