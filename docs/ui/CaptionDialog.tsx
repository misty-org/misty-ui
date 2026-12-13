// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import type { KeyboardEvent } from "react";
import { captionDialogHooks, captionDialogSlice } from "../src/caption_dialog";
import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";

const NUMBER_FORMATS = [
  { value: "arabic", label: "captionDialog.numberFormat.arabic" },
  { value: "lowerLetter", label: "captionDialog.numberFormat.lowerLetter" },
  { value: "upperLetter", label: "captionDialog.numberFormat.upperLetter" },
  { value: "lowerRoman", label: "captionDialog.numberFormat.lowerRoman" },
  { value: "upperRoman", label: "captionDialog.numberFormat.upperRoman" },
] as const;

const SEPARATORS = [
  { value: "hyphen", label: "captionDialog.separator.hyphen" },
  { value: "period", label: "captionDialog.separator.period" },
  { value: "colon", label: "captionDialog.separator.colon" },
  { value: "emDash", label: "captionDialog.separator.emDash" },
  { value: "enDash", label: "captionDialog.separator.enDash" },
] as const;

const HEADING_LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

/** `editor.html` line 3998: References ▸ Insert caption, from `captionDialogSlice` (`caption_dialog.ts`). */
export function CaptionDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("caption");
  const s = useSlice(captionDialogSlice, (state) => state);
  const hooks = captionDialogHooks(scope);
  const textRef = useElementRef<HTMLInputElement>("captionText");
  const labelRef = useElementRef<HTMLSelectElement>("captionLabel");
  const newLabelRef = useElementRef<HTMLInputElement>("captionNewLabelInput");
  // Enter inside the inline label field adds the label rather than submitting
  // the form, which would insert a caption the author has not finished
  // describing. The row is inside `#captionForm` so the browser would otherwise
  // treat Enter as "press the submit button".
  const onNewLabelKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    hooks.addLabel?.();
  };
  return (
    <div id="captionDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="captionTitle" aria-describedby="captionDescription" {...overlay}>
      <section className="dialog-card caption-dialog">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="captionTitle">{t("captionDialog.insertCaption")}</h2>
              {" "}
              <p id="captionDescription">{t("captionDialog.numberedLabelItem")}</p>
            </div>
          </div>
          {" "}
          <button id="captionClose" type="button" className="dialog-close" title={t("fieldDialog.close.title")} aria-label={t("captionDialog.closeInsertCaption.label")} onClick={() => hooks.close?.()}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        {" "}
        <form
          id="captionForm"
          className="dialog-body caption-body"
          onSubmit={(event) => {
            event.preventDefault();
            hooks.submit?.();
          }}
        >
          <div className="caption-text-row">
            <label className="dialog-field">
              {t("captionDialog.captionText")}
              <input
                ref={textRef}
                id="captionText"
                type="text"
                maxLength={255}
                placeholder={t("captionDialog.wiringDiagram.placeholder")}
                autoComplete="off"
                value={s.text}
                onChange={(event) => hooks.change?.({ text: event.currentTarget.value })}
              />
            </label>
            {" "}
            <label className="dialog-field">
              {t("layoutPositionBtn.position")}
              <select id="captionPosition" className="dialog-select" value={s.position} onChange={(event) => hooks.change?.({ position: event.currentTarget.value })}>
                <option value="below">{t("captionDialog.belowSelectedItem")}</option>
                <option value="above">{t("captionDialog.aboveSelectedItem")}</option>
              </select>
            </label>
          </div>
          {" "}
          <div className="caption-label-row">
            <label className="dialog-field">
              {t("captionDialog.label")}
              <select ref={labelRef} id="captionLabel" className="dialog-select" value={s.label} onChange={(event) => hooks.change?.({ label: event.currentTarget.value })}>
                {s.labels.map((label) => (
                  <option key={label} value={label}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            {" "}
            <button id="captionNewLabelBtn" type="button" className="dialog-button" onClick={() => hooks.newLabel?.()}>
              {t("captionDialog.newLabel")}
            </button>
            {" "}
            <button id="captionDeleteLabelBtn" type="button" className="dialog-button" disabled={s.deleteDisabled} onClick={() => hooks.deleteLabel?.()}>
              {t("captionDialog.deleteLabel")}
            </button>
          </div>
          {" "}
          <div id="captionNewLabelRow" className="bookmark-add-row" hidden={!s.newLabelShown}>
            <input
              ref={newLabelRef}
              id="captionNewLabelInput"
              type="text"
              maxLength={64}
              autoComplete="off"
              aria-label={t("captionDialog.newLabelName.label")}
              value={s.newLabel}
              onChange={(event) => hooks.change?.({ newLabel: event.currentTarget.value })}
              onKeyDown={onNewLabelKeyDown}
            />
            {" "}
            <button id="captionAddLabelBtn" type="button" className="dialog-button" onClick={() => hooks.addLabel?.()}>
              {t("bookmarkAddForm.add")}
            </button>
          </div>
          {" "}
          <label className="dialog-check">
            <input id="captionExcludeLabel" type="checkbox" checked={s.excludeLabel} onChange={(event) => hooks.change?.({ excludeLabel: event.currentTarget.checked })} />
            <span>{t("captionDialog.excludeLabelFromCaption")}</span>
          </label>
          {" "}
          <label className="dialog-field caption-numbering">
            {t("lineNumbersMenu.numbering")}
            <select id="captionNumberFormat" className="dialog-select" value={s.numberFormat} onChange={(event) => hooks.change?.({ numberFormat: event.currentTarget.value })}>
              {NUMBER_FORMATS.map((format) => (
                <option key={format.value} value={format.value}>
                  {t(format.label)}
                </option>
              ))}
            </select>
          </label>
          {" "}
          <label className="dialog-check">
            <input id="captionIncludeChapter" type="checkbox" checked={s.includeChapter} onChange={(event) => hooks.change?.({ includeChapter: event.currentTarget.checked })} />
            <span>{t("captionDialog.includeChapterNumber")}</span>
          </label>
          {" "}
          <div className="caption-pair">
            <label className="dialog-field">
              {t("captionDialog.chapterStartsWithStyle")}
              <select id="captionChapterLevel" className="dialog-select" disabled={!s.includeChapter} value={s.chapterLevel} onChange={(event) => hooks.change?.({ chapterLevel: event.currentTarget.value })}>
                {HEADING_LEVELS.map((level) => (
                  <option key={level} value={String(level)}>
                    {t("captionDialog.headingLevel", { level })}
                  </option>
                ))}
              </select>
            </label>
            {" "}
            <label className="dialog-field">
              {t("captionDialog.useSeparator")}
              <select id="captionSeparator" className="dialog-select" disabled={!s.includeChapter} value={s.separator} onChange={(event) => hooks.change?.({ separator: event.currentTarget.value })}>
                {SEPARATORS.map((separator) => (
                  <option key={separator.value} value={separator.value}>
                    {t(separator.label)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {" "}
          <p id="captionChapterNote" className="dialog-field-note" hidden={!s.includeChapter}>
            {t("captionDialog.chapterNumberComesFrom")}
          </p>
          {" "}
          <p className="caption-preview-row">
            <span className="caption-preview-label">{t("captionDialog.preview")}</span>
            <output id="captionPreview" className="caption-preview">
              {s.preview}
            </output>
          </p>
        </form>
        {" "}
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button id="captionCancel" type="button" className="dialog-button" onClick={() => hooks.close?.()}>
              {t("linkDialog.cancel")}
            </button>
            {" "}
            <button id="captionInsert" type="submit" form="captionForm" className="dialog-button dialog-button-primary">
              {t("appMenuBar.insert")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
