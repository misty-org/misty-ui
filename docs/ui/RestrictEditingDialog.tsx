// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { radioIndex } from "../src/radio_group";
import { elementOf, useElementRef, useScope, useSlice } from "../src/scope";
import { PROTECTION_LEVELS, protectionHooks, protectionSlice } from "../src/document_protection";

/** One level of the radio group, with the ref `initialFocus` and the arrow keys reach it by. */
function LevelButton({ value, labelKey, checked, tabStop }: { value: string; labelKey: string; checked: boolean; tabStop: boolean }) {
  const { t } = useT();
  const ref = useElementRef<HTMLButtonElement>(`restrictEditingLevel:${value}`);
  return (
    <button ref={ref} type="button" data-protect-level={value} role="radio" aria-checked={checked} tabIndex={tabStop ? 0 : -1}>
      {t(labelKey)}
    </button>
  );
}

/** `editor.html` line 3638: Review ▸ Restrict editing, from `protectionSlice` (`document_protection.ts`). */
export function RestrictEditingDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("restrictEditing");
  const view = useSlice(protectionSlice, (s) => s);
  const set = (patch: Partial<typeof view>) => protectionSlice.set(scope, patch);
  const hooks = () => protectionHooks(scope).hooks;
  const currentRef = useElementRef<HTMLInputElement>("restrictEditingCurrentPassword");
  const confirmRef = useElementRef<HTMLInputElement>("restrictEditingConfirmPassword");
  const checkedAt = PROTECTION_LEVELS.findIndex((level) => level.value === view.level);
  const levelFrom = (target: EventTarget | null): string | null => {
    const option = target instanceof Element ? target.closest<HTMLElement>("[data-protect-level]") : null;
    return option?.getAttribute("data-protect-level") ?? null;
  };
  const onLevelsKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const value = levelFrom(event.target);
    const next = radioIndex(event.key, PROTECTION_LEVELS.findIndex((level) => level.value === value), PROTECTION_LEVELS.length);
    if (next === null) return;
    event.preventDefault();
    const chosen = PROTECTION_LEVELS[next].value;
    hooks()?.selectLevel(chosen);
    elementOf(scope, `restrictEditingLevel:${chosen}`)?.focus();
  };
  return (
    <div id="restrictEditingDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="restrictEditingTitle" aria-describedby="restrictEditingDescription" {...overlay}>
      <section className="dialog-card dialog-card-compact">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="restrictEditingTitle">{t("protect.title")}</h2>
              <p id="restrictEditingDescription">{t("protect.descriptionShort")}</p>
            </div>
          </div>
          <button id="restrictEditingClose" type="button" className="dialog-close" title={t("watermarkDialog.close.title")} aria-label={t("protect.close.label")} onClick={() => hooks()?.cancel()}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="dialog-body">
          <div className="settings-section">
            <div className="settings-label" id="restrictEditingLevelsLabel">
              {t("protect.levels")}
            </div>
            <div
              className="segmented segmented-stacked"
              id="restrictEditingLevels"
              role="radiogroup"
              aria-labelledby="restrictEditingLevelsLabel"
              onMouseDown={(event) => {
                if (levelFrom(event.target)) event.preventDefault();
              }}
              onClick={(event) => {
                const value = levelFrom(event.target);
                if (value === null) return;
                // Matching `onButton`: a segmented control must not take the caret's
                // selection away from the document the way a plain button press would.
                event.preventDefault();
                hooks()?.selectLevel(value);
              }}
              onKeyDown={onLevelsKeyDown}
            >
              {PROTECTION_LEVELS.map((level, at) => (
                <LevelButton key={level.value} value={level.value} labelKey={level.labelKey} checked={at === checkedAt} tabStop={checkedAt < 0 ? at === 0 : at === checkedAt} />
              ))}
            </div>
          </div>
          <div className="settings-section" id="restrictEditingFormattingRow">
            <label className="dialog-check">
              <input id="restrictEditingFormatting" type="checkbox" checked={view.formatting} onChange={(e) => hooks()?.setFormatting(e.currentTarget.checked)} />{" "}
              <span>
                <strong>{t("protect.formatting")}</strong>
                <small>{t("protect.formatting.hint")}</small>
              </span>
            </label>
          </div>
          <div className="settings-section" id="restrictEditingEnforceRow" title={view.enforceTitle}>
            <label className="dialog-check">
              <input id="restrictEditingEnforce" type="checkbox" checked={view.enforce} disabled={view.enforceDisabled} onChange={(e) => hooks()?.setEnforce(e.currentTarget.checked)} />{" "}
              <span>
                <strong>{t("protect.enforce")}</strong>
                <small>{t("protect.enforce.hint")}</small>
              </span>
            </label>
          </div>
          {/* The password fields sit in a form for credential semantics only: it never
              submits, so Enter cannot reload the editor and lose the document. */}
          <form className="restrict-editing-passwords" id="restrictEditingPasswordForm" noValidate onSubmit={(event) => event.preventDefault()}>
            <div className="settings-section" id="restrictEditingCurrentRow" hidden={view.currentRowHidden}>
              <label className="dialog-field">
                {t("protect.currentPassword")}
                <input ref={currentRef} id="restrictEditingCurrentPassword" type="password" maxLength={255} autoComplete="current-password" aria-describedby="restrictEditingCurrentHint restrictEditingPasswordError" value={view.currentPassword} onChange={(e) => set({ currentPassword: e.currentTarget.value })} />
              </label>{" "}
              <small className="settings-note" id="restrictEditingCurrentHint">
                {t("protect.currentPassword.hint")}
              </small>
            </div>{" "}
            <div className="settings-section" id="restrictEditingNewRow" hidden={view.newRowHidden}>
              <label className="dialog-field">
                {t("protect.newPassword")}
                <input id="restrictEditingNewPassword" type="password" maxLength={255} autoComplete="new-password" aria-describedby="restrictEditingNewHint restrictEditingPasswordError" value={view.newPassword} onChange={(e) => set({ newPassword: e.currentTarget.value })} />
              </label>{" "}
              <label className="dialog-field">
                {t("protect.confirmPassword")}
                <input ref={confirmRef} id="restrictEditingConfirmPassword" type="password" maxLength={255} autoComplete="new-password" aria-describedby="restrictEditingPasswordError" value={view.confirmPassword} onChange={(e) => set({ confirmPassword: e.currentTarget.value })} />
              </label>{" "}
              <small className="settings-note" id="restrictEditingNewHint">
                {t("protect.newPassword.hint")}
              </small>
            </div>
          </form>
          <p className="settings-note dialog-error" id="restrictEditingPasswordError" role="alert" hidden={view.passwordErrorHidden}>
            {view.passwordError}
          </p>
          <p className="settings-note">{t("protect.authorityPassword")}</p>
          <p className="settings-note" id="restrictEditingPassword" hidden={view.passwordNoteHidden}>
            {t("protect.passwordUnverifiable")}
          </p>
        </div>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button id="restrictEditingStop" type="button" className="dialog-button dialog-button-utility" hidden={view.stopHidden} onClick={() => hooks()?.stop()}>
              {t("protect.stop")}
            </button>{" "}
            <button id="restrictEditingCancel" type="button" className="dialog-button" onClick={() => hooks()?.cancel()}>
              {t("watermarkDialog.cancel")}
            </button>{" "}
            <button id="restrictEditingApply" type="button" className="dialog-button dialog-button-primary" onClick={() => hooks()?.apply()}>
              {t("watermarkDialog.apply")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
