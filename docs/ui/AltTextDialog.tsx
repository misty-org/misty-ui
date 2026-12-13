// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { altTextLocal, altTextSlice } from "../src/editor_object_moves";
import { useT } from "../src/localize";
import { useModal, useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";

/** `editor.html` line 4217: an object's alt text, from `altTextSlice` (`editor_object_moves.ts`). */
export function AltTextDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("altText");
  const modal = useModal("altText");
  const input = useElementRef<HTMLTextAreaElement>("altTextInput");
  const text = useSlice(altTextSlice, (state) => state.text);
  const note = useSlice(altTextSlice, (state) => state.note);
  const error = useSlice(altTextSlice, (state) => state.error);
  return (
    <div id="altTextDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="altTextTitle" aria-describedby="altTextDescription" {...overlay}>
      <section className="dialog-card dialog-card-compact object-dialog">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="altTextTitle">{t("altTextDialog.altText")}</h2>
              <p id="altTextDescription">{t("altTextDialog.descriptionShort")}</p>
            </div>
          </div>
          <button id="altTextClose" type="button" className="dialog-close" title={t("altTextDialog.close.title")} aria-label={t("altTextDialog.closeAltText.label")} onClick={() => modal.close()}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <form
          id="altTextForm"
          className="dialog-body object-dialog-body"
          onSubmit={(event) => {
            event.preventDefault();
            altTextLocal(scope).apply?.();
          }}
        >
          <label htmlFor="altTextInput">{t("altTextForm.description")}</label>
          <textarea
            ref={input}
            id="altTextInput"
            rows={4}
            autoComplete="off"
            spellCheck="true"
            placeholder={t("altTextForm.eGBarChart.placeholder")}
            aria-describedby="altTextNote"
            value={text}
            onChange={(event) => altTextLocal(scope).input?.(event.currentTarget.value)}
            onKeyDown={(event) => {
              // Enter applies; Shift+Enter inserts a newline (multi-line descriptions).
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                altTextLocal(scope).apply?.();
              }
            }}
          />
          <p id="altTextNote" className={error ? "dialog-field-note error" : "dialog-field-note"} role="status" aria-live="polite">
            {note ?? t("altTextForm.leaveEmptyRemoveAlt")}
          </p>
        </form>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button id="altTextCancel" type="button" className="dialog-button" onClick={() => modal.close()}>
              {t("altTextDialog.cancel")}
            </button>
            <button id="altTextApply" type="submit" form="altTextForm" className="dialog-button dialog-button-primary">
              {t("altTextDialog.apply")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
