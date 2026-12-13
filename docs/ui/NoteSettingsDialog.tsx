// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useModal, useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { NOTE_POSITIONS, NOTE_RESTARTS, noteHandlers, noteSettingsSlice } from "../src/note_commands";

const POSITIONS = ["pageBottom", "beneathText", "sectionEnd", "documentEnd"] as const;
const FORMATS = ["decimal", "lowerLetter", "upperLetter", "lowerRoman", "upperRoman"] as const;
const RESTARTS = ["continuous", "eachSection", "eachPage"] as const;

/** `editor.html` line 3591: Footnotes and endnotes, from `noteSettingsSlice` (`note_commands.ts`). */
export function NoteSettingsDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("noteSettings");
  const modal = useModal("noteSettings");
  const kindRef = useElementRef<HTMLSelectElement>("noteSettingsKind");
  const kind = useSlice(noteSettingsSlice, (state) => state.kind);
  const position = useSlice(noteSettingsSlice, (state) => state.position);
  const format = useSlice(noteSettingsSlice, (state) => state.format);
  const keepHidden = useSlice(noteSettingsSlice, (state) => state.keepHidden);
  const start = useSlice(noteSettingsSlice, (state) => state.start);
  const restart = useSlice(noteSettingsSlice, (state) => state.restart);
  const applyTo = useSlice(noteSettingsSlice, (state) => state.scope);
  return (
    <div id="noteSettingsDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="noteSettingsTitle" {...overlay}>
      <section className="dialog-card dialog-card-compact">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="noteSettingsTitle">{t("noteSettings.title")}</h2>
            </div>
          </div>
          <button id="noteSettingsClose" type="button" className="dialog-close" title={t("watermarkDialog.close.title")} aria-label={t("noteSettings.close.label")}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="dialog-body">
          <label className="dialog-field">
            {t("noteSettings.kind")}
            <select
              ref={kindRef}
              id="noteSettingsKind"
              className="dialog-select"
              value={kind}
              onChange={(event) => noteHandlers(scope).changeKind(event.currentTarget.value === "endnote" ? "endnote" : "footnote")}
            >
              <option value="footnote">{t("noteSettings.kind.footnotes")}</option>
              <option value="endnote">{t("noteSettings.kind.endnotes")}</option>
            </select>
          </label>
          <label className="dialog-field">
            {t("noteSettings.location")}
            <select id="noteSettingsPosition" className="dialog-select" value={position} onChange={(event) => noteSettingsSlice.set(scope, { position: event.currentTarget.value })}>
              {POSITIONS.map((value) => (
                <option key={value} value={value} hidden={!NOTE_POSITIONS[kind].includes(value)}>
                  {t(`noteSettings.position.${value}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="dialog-field">
            {t("noteSettings.format")}
            <select id="noteSettingsFormat" className="dialog-select" value={format} onChange={(event) => noteSettingsSlice.set(scope, { format: event.currentTarget.value })}>
              {FORMATS.map((value) => (
                <option key={value} value={value}>
                  {t(`noteSettings.format.${value}`)}
                </option>
              ))}
              <option value="keep" hidden={keepHidden}>
                {t("noteSettings.format.keep")}
              </option>
            </select>
          </label>
          <label className="dialog-field">
            {t("noteSettings.start")}
            <input
              id="noteSettingsStart"
              type="number"
              min="0"
              max="32767"
              step="1"
              value={start}
              inputMode="numeric"
              onChange={(event) => noteSettingsSlice.set(scope, { start: event.currentTarget.value })}
            />
          </label>
          <label className="dialog-field">
            {t("noteSettings.numbering")}
            <select id="noteSettingsRestart" className="dialog-select" value={restart} onChange={(event) => noteSettingsSlice.set(scope, { restart: event.currentTarget.value })}>
              {RESTARTS.map((value) => (
                <option key={value} value={value} hidden={!NOTE_RESTARTS[kind].includes(value)}>
                  {t(`noteSettings.restart.${value}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="dialog-field">
            {t("noteSettings.scope")}
            <select id="noteSettingsScope" className="dialog-select" value={applyTo} onChange={(event) => noteSettingsSlice.set(scope, { scope: event.currentTarget.value })}>
              <option value="section">{t("noteSettings.scope.section")}</option>
              <option value="document">{t("noteSettings.scope.document")}</option>
            </select>
          </label>
        </div>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button id="noteSettingsConvert" type="button" className="dialog-button dialog-button-utility" onClick={() => noteHandlers(scope).openConvertFromSettings()}>
              {t("noteSettings.convert")}
            </button>
            <button id="noteSettingsCancel" type="button" className="dialog-button" onClick={() => modal.close()}>
              {t("watermarkDialog.cancel")}
            </button>
            <button id="noteSettingsApply" type="button" className="dialog-button dialog-button-primary" onClick={() => noteHandlers(scope).applySettings()}>
              {t("watermarkDialog.apply")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
