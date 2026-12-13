// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { a11yCheckGoTo, a11yCheckSlice } from "../src/accessibility_checker";
import { useT } from "../src/localize";
import { useModal, useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";

/** `editor.html` line 1710: Review ▸ Check accessibility, from `a11yCheckSlice` (`accessibility_checker.ts`). */
export function A11yCheckDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("a11yCheck");
  const modal = useModal("a11yCheck");
  const firstGo = useElementRef<HTMLButtonElement>("a11yCheckFirstGo");
  const done = useElementRef<HTMLButtonElement>("a11yCheckDone");
  const summary = useSlice(a11yCheckSlice, (state) => state.summary);
  const foldNoteHidden = useSlice(a11yCheckSlice, (state) => state.foldNoteHidden);
  const findings = useSlice(a11yCheckSlice, (state) => state.findings);
  const firstGoIndex = findings.findIndex((finding) => finding.goToLabel !== null);
  return (
    <div id="a11yCheckDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="a11yCheckTitle" aria-describedby="a11yCheckSummary" {...overlay}>
      <section className="dialog-card a11y-check-dialog">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="a11yCheckTitle">{t("a11yCheckDialog.title")}</h2>
              {" "}
              <p>{t("a11yCheckDialog.description")}</p>
            </div>
          </div>
          {" "}
          <button id="a11yCheckClose" type="button" className="dialog-close" title={t("a11yCheckDialog.close.title")} aria-label={t("a11yCheckDialog.close.label")} onClick={() => modal.close("done")}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        {" "}
        <div className="dialog-body">
          <p id="a11yCheckSummary" className="a11y-check-summary" role="status">
            {summary}
          </p>
          {" "}
          <p id="a11yCheckFoldNote" className="dialog-note" hidden={foldNoteHidden}>
            {t("a11yCheckDialog.foldNote")}
          </p>
          {" "}
          <p className="dialog-note">{t("a11yCheckDialog.scopeNote")}</p>
          {" "}
          <ul id="a11yCheckList" className="a11y-check-list">
            {findings.map((finding, index) => (
              <li key={index} className={`a11y-check-item is-${finding.severity}`}>
                <p className="a11y-check-head">
                  <span className="a11y-check-severity">{finding.severityText}</span> <strong>{finding.title}</strong>
                </p>
                <p className="a11y-check-where">{finding.where}</p>
                <p className="a11y-check-fix">{finding.fix}</p>
                {finding.goToLabel !== null ? (
                  <button
                    ref={index === firstGoIndex ? firstGo : undefined}
                    type="button"
                    className="dialog-button"
                    aria-label={finding.goToLabel}
                    data-a11y-initial={index === firstGoIndex ? "" : undefined}
                    onClick={() => a11yCheckGoTo(scope, index)}
                  >
                    {t("a11yCheck.goTo")}
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
        {" "}
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button ref={done} id="a11yCheckDone" type="button" className="dialog-button dialog-button-primary" data-a11y-initial={firstGoIndex < 0 ? "" : undefined} onClick={() => modal.close("done")}>
              {t("a11yCheckDialog.done")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
