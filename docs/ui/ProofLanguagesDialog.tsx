// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useModal, useModalOverlay } from "../src/modal";
import { proofLanguagesActions, proofLanguagesSlice, type ProofLanguageRowView } from "../src/proof_languages";
import { useElementRef, useScope, useSlice } from "../src/scope";

function ProofLanguageRow({ row }: { row: ProofLanguageRowView }) {
  const scope = useScope();
  const action = useElementRef<HTMLButtonElement>(`proofLanguageAction:${row.locale}`);
  return (
    <tr className="proof-lang-row" data-locale={row.locale}>
      <th scope="row" className="proof-lang-name">{row.name}</th>
      <td className="proof-lang-state">{row.state}</td>
      <td className="proof-lang-size">{row.size}</td>
      <td className="proof-lang-actions">
        <button
          ref={action}
          type="button"
          className="dialog-button proof-lang-action"
          aria-label={row.actionLabel}
          disabled={row.disabled}
          title={row.title ?? undefined}
          onClick={() => proofLanguagesActions(scope).byLocale.get(row.locale)?.()}
        >
          {row.action}
        </button>
      </td>
    </tr>
  );
}

/** `editor.html` line 3536: Proofing languages, from `proofLanguagesSlice` (`proof_languages.ts`). */
export function ProofLanguagesDialog() {
  const { t } = useT();
  const overlay = useModalOverlay("proofLanguages");
  const modal = useModal("proofLanguages");
  const done = useElementRef<HTMLButtonElement>("proofLanguagesDone");
  const rows = useSlice(proofLanguagesSlice, (state) => state.rows);
  const note = useSlice(proofLanguagesSlice, (state) => state.note);
  const noteError = useSlice(proofLanguagesSlice, (state) => state.noteError);
  return (
    <div id="proofLanguagesDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="proofLanguagesTitle" aria-describedby="proofLanguagesDescription" {...overlay}>
      <section className="dialog-card proof-lang-dialog">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="proofLanguagesTitle">{t("proofLanguagesDialog.title")}</h2>
              <p id="proofLanguagesDescription">{t("proofLanguagesDialog.descriptionShort")}</p>
            </div>
          </div>
          <button id="proofLanguagesClose" type="button" className="dialog-close" title={t("bookmarkDialog.close.title")} aria-label={t("proofLanguagesDialog.close.label")} onClick={() => modal.close("close")}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="dialog-body proof-lang-body">
          <table className="proof-lang-table">
            <thead>
              <tr>
                <th scope="col">{t("proofLanguagesDialog.columnLanguage")}</th>
                <th scope="col">{t("proofLanguagesDialog.columnProofing")}</th>
                <th scope="col">{t("proofLanguagesDialog.columnSize")}</th>
                <th scope="col">{t("proofLanguagesDialog.columnAction")}</th>
              </tr>
            </thead>
            <tbody id="proofLanguageRows">
              {(rows ?? []).map((row) => (
                <ProofLanguageRow key={row.locale} row={row} />
              ))}
            </tbody>
          </table>
          <p id="proofLanguagesStored" className="dialog-field-note">
            {t("proofLanguagesDialog.storedHere")}
          </p>
          <p id="proofLanguagesNote" className={`dialog-field-note${noteError ? " error" : ""}`} role="status" aria-live="polite">
            {note}
          </p>
          <p className="dialog-field-note">{t("proofLanguagesDialog.windowNote")}</p>
        </div>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button ref={done} id="proofLanguagesDone" type="button" className="dialog-button" onClick={() => modal.close("done")}>
              {t("proofLanguagesDialog.done")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
