// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useModal, useModalOverlay } from "../src/modal";
import { useElementRef, useSlice } from "../src/scope";
import { wordCountSlice } from "../src/word_count";

const ROWS = [
  { stat: "pages", label: "wordCountDialog.pages" },
  { stat: "words", label: "wordCountDialog.words" },
  { stat: "characters", label: "wordCountDialog.charactersNoSpaces" },
  { stat: "charactersWithSpaces", label: "wordCountDialog.charactersWithSpaces" },
  { stat: "paragraphs", label: "wordCountDialog.paragraphs" },
] as const;

/** `editor.html` line 1843: Review ▸ Word count, from `wordCountSlice` (`word_count.ts`). */
export function WordCountDialog() {
  const { t } = useT();
  const overlay = useModalOverlay("wordCount");
  const modal = useModal("wordCount");
  const done = useElementRef<HTMLButtonElement>("wordCountDone");
  const hasSelection = useSlice(wordCountSlice, (state) => state.hasSelection);
  const rows = useSlice(wordCountSlice, (state) => state.rows);
  const hideSelection = rows !== null && !hasSelection;
  return (
    <div id="wordCountDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="wordCountTitle" aria-describedby="wordCountScope" {...overlay}>
      <section className="dialog-card dialog-card-compact word-count-dialog">
        <header className="dialog-head">
          <h2 id="wordCountTitle">{t("wordCountDialog.title")}</h2>
          {" "}
          <button data-word-count-dismiss="" id="wordCountClose" type="button" className="dialog-close" title={t("wordCountDialog.close.title")} aria-label={t("wordCountDialog.close.label")} onClick={() => modal.close("done")}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        {" "}
        <div className="dialog-body">
          <table className="word-count-table">
            <thead>
              <tr>
                <th scope="col">{t("wordCountDialog.statistic")}</th>
                <th data-word-count-selection="" scope="col" hidden={hideSelection}>
                  {t("wordCountDialog.selection")}
                </th>
                <th scope="col">{t("wordCountDialog.document")}</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row.stat} data-stat={row.stat}>
                  <th scope="row">{t(row.label)}</th>
                  <td data-word-count-selection="" hidden={hideSelection}>
                    {rows?.[row.stat]?.selection}
                  </td>
                  <td data-word-count-document="">{rows?.[row.stat]?.document}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {" "}
          <p id="wordCountScope" className="word-count-scope">
            {t("wordCountDialog.scope")}
          </p>
        </div>
        {" "}
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button ref={done} data-word-count-dismiss="" id="wordCountDone" type="button" className="dialog-button dialog-button-primary" onClick={() => modal.close("done")}>
              {t("wordCountDialog.closeButton")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
