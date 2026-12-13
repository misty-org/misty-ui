// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { languageSelectionHooks, languageSelectionSlice } from "../src/language_selection";

/** `editor.html` line 1980: Format ▸ Language, from `languageSelectionSlice` (`language_selection.ts`). */
export function TextLanguageDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("textLanguage");
  const search = useElementRef<HTMLInputElement>("textLanguageSearch");
  const query = useSlice(languageSelectionSlice, (s) => s.query);
  const options = useSlice(languageSelectionSlice, (s) => s.options);
  const value = useSlice(languageSelectionSlice, (s) => s.value);
  const note = useSlice(languageSelectionSlice, (s) => s.note);
  const hooks = () => languageSelectionHooks(scope).hooks;
  return (
    <div id="textLanguageDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="textLanguageTitle" aria-describedby="textLanguageDescription" {...overlay}>
      <section className="dialog-card dialog-card-compact text-language-dialog">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="textLanguageTitle">{t("textLanguageDialog.title")}</h2>
              <p id="textLanguageDescription">{t("textLanguageDialog.description")}</p>
            </div>
          </div>
          <button data-text-language-dismiss="" id="textLanguageClose" type="button" className="dialog-close" title={t("textLanguageDialog.close.title")} aria-label={t("textLanguageDialog.close.label")} onClick={() => hooks()?.cancel()}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <form
          id="textLanguageForm"
          className="dialog-body text-language-body"
          onSubmit={(event) => {
            event.preventDefault();
            hooks()?.submit();
          }}
        >
          <label htmlFor="textLanguageSearch">{t("textLanguageDialog.search")}</label>{" "}
          <input
            ref={search}
            id="textLanguageSearch"
            type="search"
            autoComplete="off"
            spellCheck="false"
            aria-controls="textLanguageList"
            value={query}
            onChange={(e) => hooks()?.search(e.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
              event.preventDefault();
              hooks()?.step(event.key === "ArrowDown" ? 1 : -1);
            }}
          />{" "}
          <select
            id="textLanguageList"
            className="dialog-listbox"
            size={10}
            aria-label={t("textLanguageDialog.list.label")}
            aria-describedby="textLanguageNote"
            value={value}
            onChange={(e) => hooks()?.pick(e.currentTarget.value)}
            onDoubleClick={(e) => e.currentTarget.form?.requestSubmit()}
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.text}
              </option>
            ))}
          </select>{" "}
          <p id="textLanguageNote" className="dialog-field-note" role="status" aria-live="polite">
            {note}
          </p>
        </form>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button data-text-language-dismiss="" id="textLanguageCancel" type="button" className="dialog-button" onClick={() => hooks()?.cancel()}>
              {t("textLanguageDialog.cancel")}
            </button>{" "}
            <button id="textLanguageApply" type="submit" form="textLanguageForm" className="dialog-button dialog-button-primary">
              {t("textLanguageDialog.applyButton")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
