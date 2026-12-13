// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { aboutSlice } from "../src/about_dialog";
import { useT } from "../src/localize";
import { useModal, useModalOverlay } from "../src/modal";
import { useElementRef, useSlice } from "../src/scope";

/** `editor.html` line 2005: Help ▸ About, its version from `aboutSlice` (`about_dialog.ts`). */
export function AboutDialog() {
  const { t } = useT();
  const overlay = useModalOverlay("about");
  const modal = useModal("about");
  const version = useSlice(aboutSlice, (state) => state.version);
  // Both dismissals, not just the X: About has a body and now has an action row
  // under it too (HF-265 D3), and `[data-about-dismiss]` is how one handler
  // serves both so neither can be the one that is wired and neither forgotten.
  const dismiss = () => modal.close();
  return (
    <div id="aboutDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="aboutTitle" aria-describedby="aboutDescription" {...overlay}>
      <section className="dialog-card dialog-card-compact about-dialog">
        <header className="dialog-head">
          <div className="dialog-heading">
            <img className="about-mark" src="./opendoc-mark.svg" alt="" width="36" height="36" />
            {" "}
            <div>
              <h2 id="aboutTitle">{t("aboutDialog.aboutOpendoc")}</h2>
              {" "}
              <p id="aboutDescription">{t("aboutDialog.descriptionShort")}</p>
            </div>
          </div>
          {" "}
          <button ref={useElementRef<HTMLButtonElement>("aboutClose")} data-about-dismiss="" id="aboutClose" type="button" className="dialog-close" title={t("aboutDialog.close.title")} aria-label={t("aboutDialog.closeAbout.label")} onClick={dismiss}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        {" "}
        <div className="dialog-body about-body">
          <dl className="about-facts">
            <dt>{t("aboutDialog.engineVersion")}</dt>
            {" "}
            <dd id="aboutVersion">{version ?? "—"}</dd>
            {" "}
            <dt>{t("aboutDialog.licence")}</dt>
            {" "}
            <dd>{t("aboutDialog.apache20")}</dd>
            {" "}
            <dt>{t("aboutDialog.rendering")}</dt>
            {" "}
            <dd>{t("aboutDialog.localDocumentNeverLeaves")}</dd>
          </dl>
          {" "}
          <p className="about-links">
            <a href="https://github.com/CasualOffice/opendoc" rel="noreferrer noopener" target="_blank">
              {t("aboutDialog.sourceCode")}
            </a>
            {" "}
            <a href="https://github.com/CasualOffice/opendoc/blob/main/LICENSE" rel="noreferrer noopener" target="_blank">
              {t("aboutDialog.licence2")}
            </a>
            {" "}
            <a href="https://github.com/CasualOffice/opendoc/issues" rel="noreferrer noopener" target="_blank">
              {t("aboutDialog.reportIssue")}
            </a>
          </p>
        </div>
        {" "}
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button data-about-dismiss="" id="aboutDone" type="button" className="dialog-button dialog-button-primary" onClick={dismiss}>
              {t("aboutDialog.closeButton")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
