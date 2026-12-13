// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef } from "../src/scope";
import { useRibbonPanel } from "../src/ribbon_tabs_wiring";

import { useT } from "../src/localize";
import { useStylesTrigger } from "../src/editor_ribbon";
import { RibbonButton, RibbonInput } from "./kit/RibbonControl";
import { ColorApplyBar } from "./kit/ColorPicker";
import { SpacingButton } from "./SpacingButton";
import { FormattingMarksButtons } from "./FormattingMarksMenu";

/** `editor.html` line 787. */
export function PanelHome() {
  const ribbonPanel = useRibbonPanel("home");
  const stylesTrigger = useStylesTrigger();
  const { t } = useT();
  return (
    <div id="panelHome" className="ribbon-panel" data-panel="home" role="tabpanel" aria-labelledby="tabHome" {...ribbonPanel}>
      <div className="rgroup" data-group="undo">
        <div className="rgroup-ctl undo-ctl">
          <div className="stackrows undo-stack">
            <RibbonButton id="undoBtn" type="button" className="fmt" title={t("panelHome.undoZ.title")} aria-label={t("panelHome.undo.label")} disabled>
              <span className="ms" aria-hidden="true">
                undo
              </span>
            </RibbonButton>
            <RibbonButton id="redoBtn" type="button" className="fmt" title={t("panelHome.redoZ.title")} aria-label={t("panelHome.redo.label")} disabled>
              <span className="ms" aria-hidden="true">
                redo
              </span>
            </RibbonButton>
          </div>
        </div>
        <span className="rgroup-label">
          {t("panelHome.undo")}
        </span>
      </div>
      <div className="rgroup" data-group="clipboard" data-ribbon-pinned="">
        <div className="rgroup-ctl clipboard-ctl">
          <RibbonButton id="pasteBtn" type="button" className="fmt fmt-big" title={t("panelHome.pasteV.title")} aria-label={t("panelHome.paste.label")} disabled>
            <span className="ms" aria-hidden="true">
              content_paste
            </span>
            <span className="fmt-big-label">
              {t("pasteBtn.paste")}
            </span>
          </RibbonButton>
          <div className="stackrows">
            <RibbonButton id="cutBtn" type="button" className="fmt" title={t("panelHome.cutX.title")} aria-label={t("panelHome.cut.label")} disabled>
              <span className="ms" aria-hidden="true">
                content_cut
              </span>
            </RibbonButton>
            <RibbonButton id="copyBtn" type="button" className="fmt" title={t("panelHome.copyC.title")} aria-label={t("panelHome.copy.label")} disabled>
              <span className="ms" aria-hidden="true">
                content_copy
              </span>
            </RibbonButton>
          </div>
          <RibbonButton id="formatPainter" type="button" className="fmt" title={t("panelHome.formatPainterCopyFormatting.title")} aria-label={t("panelHome.formatPainter.label")} aria-pressed="false">
            <span className="ms" aria-hidden="true">
              format_paint
            </span>
          </RibbonButton>
        </div>
        <span className="rgroup-label">
          {t("panelHome.clipboard")}
        </span>
      </div>
      <div className="rgroup" data-group="font">
        <div className="rgroup-ctl">
          <div className="fmt-rows">
            <div className="fmt-row-line">
              <div className="ctl font-family-control" title={t("panelHome.font.title")}>
                <RibbonButton type="button" id="fontFamily" className="font-family-trigger" aria-haspopup="listbox" aria-expanded="false" aria-controls="fontMenu" aria-label={t("panelHome.font.label")}>
                  <span ref={useElementRef("fontFamilyLabel")} id="fontFamilyLabel" className="font-family-label">
                    {t("fontFamily.font")}
                  </span>
                  <span className="ms font-family-caret" aria-hidden="true">
                    arrow_drop_down
                  </span>
                </RibbonButton>
              </div>
              <label className="ctl size" title={t("panelHome.fontSizePt.title")}>
                <RibbonInput id="fontSize" type="number" min="1" max="1638" step="0.5" inputMode="decimal" list="fontSizeSuggestions" placeholder={t("panelHome.size.placeholder")} aria-label={t("panelHome.fontSizePoints.label")} />
                <datalist id="fontSizeSuggestions">
                  <option value="8" />
                  <option value="9" />
                  <option value="10" />
                  <option value="11" />
                  <option value="12" />
                  <option value="14" />
                  <option value="16" />
                  <option value="18" />
                  <option value="20" />
                  <option value="24" />
                  <option value="28" />
                  <option value="32" />
                  <option value="36" />
                  <option value="48" />
                  <option value="72" />
                </datalist>
              </label>
              <RibbonButton id="shrinkFont" type="button" className="fmt grow-shrink" title={t("panelHome.decreaseFontSize.title")} aria-label={t("panelHome.decreaseFontSize.label")}>
                <span className="grow-glyph" aria-hidden="true">
                  A
                  <span className="grow-sign">
                    −
                  </span>
                </span>
              </RibbonButton>
              <RibbonButton id="growFont" type="button" className="fmt grow-shrink" title={t("panelHome.increaseFontSize.title")} aria-label={t("panelHome.increaseFontSize.label")}>
                <span className="grow-glyph grow-glyph-big" aria-hidden="true">
                  A
                  <span className="grow-sign">
                    +
                  </span>
                </span>
              </RibbonButton>
              <RibbonButton id="changeCaseBtn" type="button" className="fmt" title={t("panelHome.changeCase.title")} aria-label={t("panelHome.changeCase.label")} aria-haspopup="menu" aria-expanded="false">
                <span className="format-glyph case-glyph" aria-hidden="true">
                  {t("changeCaseBtn.aa")}
                </span>
              </RibbonButton>
              <RibbonButton id="clearFormatting" type="button" className="fmt" title={t("panelHome.clearDirectFormatting.title")} aria-label={t("panelHome.clearDirectFormatting.label")}>
                <span className="ms" aria-hidden="true">
                  format_clear
                </span>
              </RibbonButton>
              <RibbonButton id="fontAdvancedBtn" className="fmt" type="button" title={t("fontAdvanced.command")} aria-label={t("fontAdvanced.command")} aria-haspopup="dialog" aria-controls="fontAdvancedDialog" disabled>
                <span className="ms" aria-hidden="true">
                  open_in_full
                </span>
              </RibbonButton>
            </div>
            <div className="fmt-row-line">
              <RibbonButton id="bold" type="button" className="fmt" title={t("panelHome.boldB.title")} aria-label={t("panelHome.bold.label")} aria-pressed="false">
                <span className="format-glyph bold-glyph" aria-hidden="true">
                  B
                </span>
              </RibbonButton>
              <RibbonButton id="italic" type="button" className="fmt" title={t("panelHome.italicI.title")} aria-label={t("panelHome.italic.label")} aria-pressed="false">
                <span className="format-glyph italic-glyph" aria-hidden="true">
                  I
                </span>
              </RibbonButton>
              <span className="list-split underline-split">
                <RibbonButton id="underline" type="button" className="fmt list-split-main" title={t("panelHome.underlineU.title")} aria-label={t("panelHome.underline.label")} aria-pressed="false">
                  <span className="format-glyph underline-glyph" aria-hidden="true">
                    U
                  </span>
                </RibbonButton>
                <RibbonButton id="underlineMenuBtn" type="button" className="fmt list-caret" title={t("panelHome.underlineStyleColor.title")} aria-label={t("panelHome.underlineStyleColor.label")} aria-haspopup="dialog" aria-controls="underlineMenu" aria-expanded="false">
                  <span className="ms" aria-hidden="true">
                    arrow_drop_down
                  </span>
                </RibbonButton>
              </span>
              <RibbonButton id="strike" type="button" className="fmt" title={t("panelHome.strikethrough.title")} aria-label={t("panelHome.strikethrough.label")} aria-pressed="false">
                <span className="format-glyph strike-glyph" aria-hidden="true">
                  S
                </span>
              </RibbonButton>
              <RibbonButton id="subscript" type="button" className="fmt" title={t("panelHome.subscript.title")} aria-label={t("panelHome.subscript.label")}>
                <span className="ms" aria-hidden="true">
                  subscript
                </span>
              </RibbonButton>
              <RibbonButton id="superscript" type="button" className="fmt" title={t("panelHome.superscript.title")} aria-label={t("panelHome.superscript.label")}>
                <span className="ms" aria-hidden="true">
                  superscript
                </span>
              </RibbonButton>
              <span className="rgroup-mini-divider" aria-hidden="true" />
              <div className="ctl color-control" title={t("panelHome.textColor.title")}>
                <RibbonButton type="button" id="textColorApply" className="color-apply" aria-label={t("panelHome.applyTextColor.label")}>
                  <span className="color-apply-glyph" aria-hidden="true">
                    A
                  </span>
                  <ColorApplyBar id="textColorBar" kind="text" />
                </RibbonButton>
                <RibbonButton type="button" id="textColor" className="color-caret" aria-haspopup="dialog" aria-expanded="false" aria-controls="textColorMenu" aria-label={t("panelHome.textColor.label")}>
                  <span className="ms" aria-hidden="true">
                    arrow_drop_down
                  </span>
                </RibbonButton>
              </div>
              <div className="ctl color-control color-control-highlight" title={t("panelHome.highlightColor.title")}>
                <RibbonButton type="button" id="highlightApply" className="color-apply color-apply-highlight" aria-label={t("panelHome.applyHighlight.label")}>
                  <span className="ms color-apply-glyph" aria-hidden="true">
                    ink_highlighter
                  </span>
                  <ColorApplyBar id="highlightBar" kind="highlight" />
                </RibbonButton>
                <RibbonButton type="button" id="highlight" className="color-caret" aria-haspopup="dialog" aria-expanded="false" aria-controls="highlightMenu" aria-label={t("panelHome.highlightColor.label")}>
                  <span className="ms" aria-hidden="true">
                    arrow_drop_down
                  </span>
                </RibbonButton>
              </div>
            </div>
          </div>
        </div>
        <span className="rgroup-label">
          {t("panelHome.font")}
        </span>
      </div>
      <div className="rgroup" data-group="paragraph">
        <div className="rgroup-ctl">
          <div className="fmt-rows">
            <div className="fmt-row-line">
              <span className="list-split">
                <RibbonButton id="bulletList" type="button" className="fmt list-split-main" title={t("panelHome.bulletedList.title")} aria-label={t("panelHome.bulletedList.label")} aria-pressed="false">
                  <span className="ms" aria-hidden="true">
                    format_list_bulleted
                  </span>
                </RibbonButton>
                <RibbonButton id="bulletListMenuBtn" type="button" className="fmt list-caret" title={t("panelHome.bulletStyle.title")} aria-label={t("panelHome.bulletStyle.label")} aria-haspopup="menu" aria-controls="bulletGalleryMenu" aria-expanded="false">
                  <span className="ms" aria-hidden="true">
                    arrow_drop_down
                  </span>
                </RibbonButton>
              </span>
              <span className="list-split">
                <RibbonButton id="numberedList" type="button" className="fmt list-split-main" title={t("panelHome.numberedList.title")} aria-label={t("panelHome.numberedList.label")} aria-pressed="false">
                  <span className="ms" aria-hidden="true">
                    format_list_numbered
                  </span>
                </RibbonButton>
                <RibbonButton id="numberedListMenuBtn" type="button" className="fmt list-caret" title={t("panelHome.numberingFormat.title")} aria-label={t("panelHome.numberingFormat.label")} aria-haspopup="menu" aria-controls="numberGalleryMenu" aria-expanded="false">
                  <span className="ms" aria-hidden="true">
                    arrow_drop_down
                  </span>
                </RibbonButton>
              </span>
              <RibbonButton id="checkList" type="button" className="fmt" title={t("panelHome.checklist.title")} aria-label={t("panelHome.checklist.label")} aria-pressed="false">
                <span className="ms" aria-hidden="true">
                  checklist
                </span>
              </RibbonButton>
              <RibbonButton id="indentDec" type="button" className="fmt" title={t("panelHome.decreaseIndentTab.title")} aria-label={t("panelHome.decreaseIndent.label")}>
                <span className="ms" aria-hidden="true">
                  format_indent_decrease
                </span>
              </RibbonButton>
              <RibbonButton id="indentInc" type="button" className="fmt" title={t("panelHome.increaseIndentTab.title")} aria-label={t("panelHome.increaseIndent.label")}>
                <span className="ms" aria-hidden="true">
                  format_indent_increase
                </span>
              </RibbonButton>
              <RibbonButton id="paraOptsBtn" type="button" className="fmt" title={t("panelHome.paragraphProperties.title")} aria-label={t("panelHome.paragraphProperties.label")} aria-controls="paragraphPropertiesPanel" aria-expanded="false">
                <span className="ms" aria-hidden="true">
                  tune
                </span>
              </RibbonButton>
              <FormattingMarksButtons />
            </div>
            <div className="fmt-row-line">
              <RibbonButton id="alignStart" type="button" className="fmt" title={t("panelHome.alignLeft.title")} aria-label={t("panelHome.alignLeft.label")} aria-pressed="false">
                <span className="ms" aria-hidden="true">
                  format_align_left
                </span>
              </RibbonButton>
              <RibbonButton id="alignCenter" type="button" className="fmt" title={t("panelHome.center.title")} aria-label={t("panelHome.center.label")} aria-pressed="false">
                <span className="ms" aria-hidden="true">
                  format_align_center
                </span>
              </RibbonButton>
              <RibbonButton id="alignEnd" type="button" className="fmt" title={t("panelHome.alignRight.title")} aria-label={t("panelHome.alignRight.label")} aria-pressed="false">
                <span className="ms" aria-hidden="true">
                  format_align_right
                </span>
              </RibbonButton>
              <RibbonButton id="alignJustify" type="button" className="fmt" title={t("panelHome.justify.title")} aria-label={t("panelHome.justify.label")} aria-pressed="false">
                <span className="ms" aria-hidden="true">
                  format_align_justify
                </span>
              </RibbonButton>
              <SpacingButton>
                <span className="ms" aria-hidden="true">
                  format_line_spacing
                </span>
              </SpacingButton>
              <RibbonButton id="restartList" type="button" className="fmt" title={t("panelHome.restartNumberingAt1.title")} aria-label={t("panelHome.restartNumberingAt1.label")}>
                <span className="ms" aria-hidden="true">
                  restart_alt
                </span>
              </RibbonButton>
              <RibbonButton id="continueList" type="button" className="fmt" title={t("panelHome.continuePreviousNumbering.title")} aria-label={t("panelHome.continuePreviousNumbering.label")}>
                <span className="ms" aria-hidden="true">
                  low_priority
                </span>
              </RibbonButton>
            </div>
          </div>
        </div>
        <span className="rgroup-label">
          {t("panelHome.paragraph")}
        </span>
      </div>
      <div className="rgroup rgroup-styles" data-group="styles">
        <div className="rgroup-ctl styles-ctl">
          <div className="ctl styles-control" title={t("panelHome.paragraphStyle.title")}>
            <RibbonButton type="button" id="stylesTrigger" className={stylesTrigger?.placeholder ? "styles-trigger is-placeholder" : "styles-trigger"} aria-haspopup="listbox" aria-expanded="false" aria-controls="stylesMenu" aria-label={stylesTrigger?.label ?? t("panelHome.paragraphStyle.label")} data-active-style={stylesTrigger?.activeStyle}>
              <span id="stylesTriggerLabel" className="styles-trigger-label">
                {stylesTrigger?.text ?? t("stylesTrigger.normal")}
              </span>
              <span className="ms styles-trigger-caret" aria-hidden="true">
                arrow_drop_down
              </span>
            </RibbonButton>
          </div>
        </div>
        <span className="rgroup-label">
          {t("panelHome.styles")}
        </span>
      </div>
      <div className="rgroup" data-group="editing" data-ribbon-pinned="">
        <div className="rgroup-ctl editing-ctl">
          <div className="stackrows">
            <RibbonButton id="findBtn" type="button" className="fmt" title={t("panelHome.findReplaceF.title")} aria-label={t("panelHome.findReplace.label")} disabled>
              <span className="ms" aria-hidden="true">
                search
              </span>
            </RibbonButton>
            <RibbonButton id="replaceBtn" type="button" className="fmt" title={t("panelHome.replace.label")} aria-label={t("panelHome.replace.label")} disabled>
              <span className="ms" aria-hidden="true">
                find_replace
              </span>
            </RibbonButton>
          </div>
        </div>
        <span className="rgroup-label">
          {t("panelHome.editing")}
        </span>
      </div>
    </div>
  );
}
