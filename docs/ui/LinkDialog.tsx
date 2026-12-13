// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { linkActions, linkDialogSlice } from "../src/editor_link_dialog";
import { useT } from "../src/localize";
import { useModal, useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";

/** `editor.html` line 4166: Insert / edit link, from `linkDialogSlice` (`editor_link_dialog.ts`). */
export function LinkDialog() {
  const { t } = useT();
  const scope = useScope();
  const actions = linkActions(scope);
  const overlay = useModalOverlay("link");
  const modal = useModal("link");
  const urlRef = useElementRef<HTMLInputElement>("linkUrlInput");
  const placeRef = useElementRef<HTMLSelectElement>("linkPlaceSelect");
  const title = useSlice(linkDialogSlice, (s) => s.title);
  const mode = useSlice(linkDialogSlice, (s) => s.mode);
  const text = useSlice(linkDialogSlice, (s) => s.text);
  const url = useSlice(linkDialogSlice, (s) => s.url);
  const tooltip = useSlice(linkDialogSlice, (s) => s.tooltip);
  const place = useSlice(linkDialogSlice, (s) => s.place);
  const places = useSlice(linkDialogSlice, (s) => s.places);
  const placesPlaceholder = useSlice(linkDialogSlice, (s) => s.placesPlaceholder);
  const placeDisabled = useSlice(linkDialogSlice, (s) => s.placeDisabled);
  const placeEmptyHidden = useSlice(linkDialogSlice, (s) => s.placeEmptyHidden);
  const note = useSlice(linkDialogSlice, (s) => s.note);
  const noteError = useSlice(linkDialogSlice, (s) => s.noteError);
  const removeHidden = useSlice(linkDialogSlice, (s) => s.removeHidden);
  const urlInvalid = useSlice(linkDialogSlice, (s) => s.urlInvalid);
  const isPlace = mode === "place";
  return (
    <div id="linkDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="linkDialogTitle" aria-describedby="linkDialogDescription" {...overlay} onKeyDown={(e) => actions.dialogKeyDown?.(e)}>
      <section className="dialog-card link-dialog">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="linkDialogTitle">{title ?? t("linkDialog.insertLink")}</h2>
              {" "}
              <p id="linkDialogDescription">{t("linkDialog.linkSelectedTextWeb")}</p>
            </div>
          </div>
          {" "}
          <button id="linkDialogClose" type="button" className="dialog-close" title={t("linkDialog.close.title")} aria-label={t("linkDialog.closeLinkDialog.label")} onClick={() => modal.close()}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        {" "}
        <form
          id="linkDialogForm"
          className="dialog-body link-body"
          onSubmit={(e) => {
            e.preventDefault();
            actions.dialogSubmit?.();
          }}
        >
          <label htmlFor="linkTextInput">{t("linkDialogForm.textDisplay")}</label>
          {" "}
          <input id="linkTextInput" type="text" autoComplete="off" spellCheck="false" placeholder={t("linkDialogForm.textShownDocument.placeholder")} value={text} onChange={(e) => actions.dialogField?.("text", e.currentTarget.value)} />
          {" "}
          <div className="link-mode-row">
            <span className="link-field-label" id="linkTargetLabel">
              {t("linkDialogForm.link")}
            </span>
            {" "}
            <div className="link-mode" role="tablist" aria-labelledby="linkTargetLabel">
              <button type="button" id="linkModeUrl" className={isPlace ? "link-mode-tab" : "link-mode-tab is-active"} role="tab" aria-selected={!isPlace} aria-controls="linkModeUrlPanel" onClick={() => actions.dialogMode?.("url")}>
                {t("linkDialogForm.webAddress")}
              </button>
              {" "}
              <button type="button" id="linkModePlace" className={isPlace ? "link-mode-tab is-active" : "link-mode-tab"} role="tab" aria-selected={isPlace} aria-controls="linkModePlacePanel" onClick={() => actions.dialogMode?.("place")}>
                {t("linkDialogForm.placeDocument")}
              </button>
            </div>
          </div>
          {" "}
          <div id="linkModeUrlPanel" className="link-mode-panel" role="tabpanel" aria-labelledby="linkModeUrl" hidden={isPlace}>
            <input
              ref={urlRef}
              id="linkUrlInput"
              type="text"
              autoComplete="off"
              spellCheck="false"
              inputMode="url"
              placeholder="https://example.com"
              aria-label={t("linkModeUrlPanel.webAddress.label")}
              aria-invalid={urlInvalid === null ? undefined : urlInvalid}
              value={url}
              onChange={(e) => actions.dialogField?.("url", e.currentTarget.value)}
            />
          </div>
          {" "}
          <div id="linkModePlacePanel" className="link-mode-panel" role="tabpanel" aria-labelledby="linkModePlace" hidden={!isPlace}>
            <select ref={placeRef} id="linkPlaceSelect" className="dialog-select" aria-label={t("linkModePlacePanel.placeDocument.label")} disabled={placeDisabled} value={place} onChange={(e) => actions.dialogPlace?.(e.currentTarget.value)}>
              <option value="">{placesPlaceholder ?? t("linkPlaceSelect.chooseBookmark")}</option>
              {places.map((name) => (
                <option key={name} value={`#${name}`}>
                  {name}
                </option>
              ))}
            </select>
            {" "}
            <p id="linkPlaceEmpty" className="dialog-field-note" hidden={placeEmptyHidden}>
              {t("linkModePlacePanel.noBookmarksYetAdd")}
            </p>
          </div>
          {" "}
          <label htmlFor="linkTooltipInput">
            {`${t("linkDialogForm.screentip")} `}
            <span className="link-optional">{t("linkDialogForm.optional")}</span>
          </label>
          {" "}
          <input id="linkTooltipInput" type="text" autoComplete="off" spellCheck="false" placeholder={t("linkDialogForm.textShownHover.placeholder")} aria-describedby="linkDialogNote" value={tooltip} onChange={(e) => actions.dialogField?.("tooltip", e.currentTarget.value)} />
          {" "}
          <p id="linkDialogNote" className={noteError ? "dialog-field-note error" : "dialog-field-note"} role="status" aria-live="polite">
            {note}
          </p>
        </form>
        {" "}
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button id="linkRemoveBtn" type="button" className="dialog-button" hidden={removeHidden} onClick={() => actions.dialogRemove?.()}>
              {t("linkDialog.removeLink")}
            </button>
            {" "}
            <button id="linkCancelBtn" type="button" className="dialog-button" onClick={() => actions.dialogCancel?.()}>
              {t("linkDialog.cancel")}
            </button>
            {" "}
            <button id="linkApplyBtn" type="submit" form="linkDialogForm" className="dialog-button dialog-button-primary">
              {t("linkDialog.apply")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
