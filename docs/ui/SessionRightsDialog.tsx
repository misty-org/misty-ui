// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useModal, useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { sessionRightsHooks, sessionRightsSlice } from "../src/session_rights";

/** `editor.html` line 3735: Manage access, from `sessionRightsSlice` (`session_rights.ts`). */
export function SessionRightsDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("sessionRights");
  const modal = useModal("sessionRights");
  const close = useElementRef<HTMLButtonElement>("sessionRightsClose");
  const apply = useElementRef<HTMLButtonElement>("sessionRightsApply");
  const firstRole = useElementRef<HTMLSelectElement>("sessionRightsFirstRole");
  const rows = useSlice(sessionRightsSlice, (s) => s.rows);
  const revision = useSlice(sessionRightsSlice, (s) => s.revision);
  const hooks = sessionRightsHooks(scope);
  return (
    <div id="sessionRightsDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="sessionRightsTitle" aria-describedby="sessionRightsDescription" {...overlay}>
      <section className="dialog-card dialog-card-compact">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="sessionRightsTitle">{t("rights.title")}</h2>
              <p id="sessionRightsDescription">{t("rights.descriptionShort")}</p>
            </div>
          </div>
          <button ref={close} id="sessionRightsClose" type="button" className="dialog-close" title={t("watermarkDialog.close.title")} aria-label={t("rights.close.label")} onClick={() => modal.close()}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="dialog-body">
          <div className="settings-section">
            <div className="settings-label" id="sessionRightsListLabel">
              {t("rights.people")}
            </div>
            <div className="rights-list" id="sessionRightsList" role="group" aria-labelledby="sessionRightsListLabel">
              {(rows ?? []).map((row, at) => (
                <div key={`${revision}:${row.participant}`} className="rights-row" data-participant={String(row.participant)}>
                  {/* A NUMBER, because that is all the protocol carries — see the header. */}
                  <span className="rights-who">{t("rights.participant", { number: row.participant })}</span>
                  <select
                    ref={at === 0 ? firstRole : undefined}
                    className="rights-role"
                    aria-label={t("rights.participant", { number: row.participant })}
                    defaultValue={row.role ?? t(row.roleKey)}
                    // A participant whose ceiling admits exactly one role cannot be moved, so
                    // the picker says so instead of offering a gesture with one outcome.
                    disabled={row.options.length <= 1 && row.role !== null}
                    onChange={(e) => hooks.choose(row.participant, e.currentTarget.value)}
                  >
                    {/* A custom grant gets a first option naming itself, selected and disabled:
                        the reader is told what the participant holds without being offered a
                        value that is not a role. */}
                    {row.role === null ? <option disabled>{t(row.roleKey)}</option> : null}
                    {row.options.map((option) => (
                      <option key={option.value} value={option.value}>
                        {t(option.labelKey)}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            <p className="settings-note" id="sessionRightsEmpty" hidden={rows !== null && rows.length > 0}>
              {t("rights.empty")}
            </p>
          </div>
          <p className="settings-note">{t("rights.authority")}</p>
          <p className="dialog-field-note">{t("rights.note")}</p>
        </div>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button id="sessionRightsCancel" type="button" className="dialog-button" onClick={() => modal.close()}>
              {t("watermarkDialog.cancel")}
            </button>{" "}
            <button ref={apply} id="sessionRightsApply" type="button" className="dialog-button dialog-button-primary" disabled={rows !== null && rows.length === 0} onClick={() => hooks.apply()}>
              {t("watermarkDialog.apply")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
