// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { versionNameHooks, versionNameSlice } from "../src/editor_versions";

/** `editor.html` line 3479: name a version, from `versionNameSlice` (`editor_versions.ts`), worded for a shared
 *  room's version while `shared` holds. */
export function VersionNameDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("versionName");
  const input = useElementRef<HTMLInputElement>("versionNameInput");
  const value = useSlice(versionNameSlice, (s) => s.value);
  const shared = useSlice(versionNameSlice, (s) => s.shared);
  const finish = (result: string | null) => versionNameHooks(scope).finish(result);
  return (
    <div id="versionNameDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="versionNameTitle" aria-describedby="versionNameDescription" {...overlay}>
      <section className="dialog-card dialog-card-compact">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="versionNameTitle">{t(shared ? "versionHistory.shared.prompt.title" : "versionNameDialog.nameThisVersion")}</h2>
              <p id="versionNameDescription">{t(shared ? "versionHistory.shared.prompt.description" : "versionNameDialog.descriptionShort")}</p>
            </div>
          </div>
          <button id="versionNameClose" type="button" className="dialog-close" title={t("versionNameDialog.close.title")} aria-label={t("versionNameDialog.closeNameVersion.label")} onClick={() => finish(null)}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="dialog-body">
          <label className="dialog-field field-wide">
            {t("versionNameDialog.versionName")}
            <input
              ref={input}
              id="versionNameInput"
              type="text"
              maxLength={120}
              autoComplete="off"
              spellCheck="false"
              placeholder={t("versionNameDialog.egBeforeReview.placeholder")}
              value={value}
              onChange={(e) => versionNameSlice.set(scope, { value: e.currentTarget.value })}
            />
          </label>
          <p id="versionNameNote" className="dialog-field-note">
            {t(shared ? "versionHistory.shared.prompt.note" : "versionNameDialog.namingDoesNotChange")}
          </p>
        </div>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button id="versionNameCancel" type="button" className="dialog-button" onClick={() => finish(null)}>
              {t("versionNameDialog.cancel")}
            </button>
            <button id="versionNameConfirm" type="button" className="dialog-button dialog-button-primary" onClick={() => finish(versionNameSlice.get(scope).value.trim())}>
              {t(shared ? "versionHistory.shared.prompt.confirm" : "versionNameDialog.save")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
