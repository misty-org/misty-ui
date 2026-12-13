// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useModal, useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { convertNotesSlice, noteHandlers } from "../src/note_commands";

const CONVERSIONS = [
  { value: "footnotesToEndnotes", label: "convertNotes.footnotesToEndnotes" },
  { value: "endnotesToFootnotes", label: "convertNotes.endnotesToFootnotes" },
  { value: "swap", label: "convertNotes.swap" },
] as const;

function ConversionChoice({ value, label }: { value: string; label: string }) {
  const { t } = useT();
  const scope = useScope();
  const ref = useElementRef<HTMLInputElement>(`convertNotes:${value}`);
  const checked = useSlice(convertNotesSlice, (state) => state.conversion === value);
  return (
    <label className="dialog-check">
      <input ref={ref} type="radio" name="convertNotes" value={value} checked={checked} onChange={() => convertNotesSlice.set(scope, { conversion: value })} />
      <span>{t(label)}</span>
    </label>
  );
}

/** `editor.html` line 3616: Convert notes, from `convertNotesSlice` (`note_commands.ts`). */
export function ConvertNotesDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("convertNotes");
  const modal = useModal("convertNotes");
  const selectionOnly = useSlice(convertNotesSlice, (state) => state.selectionOnly);
  const selectionDisabled = useSlice(convertNotesSlice, (state) => state.selectionDisabled);
  const selectionTitle = useSlice(convertNotesSlice, (state) => state.selectionTitle);
  return (
    <div id="convertNotesDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="convertNotesTitle" {...overlay}>
      <section className="dialog-card dialog-card-compact">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="convertNotesTitle">{t("convertNotes.title")}</h2>
            </div>
          </div>
          <button id="convertNotesClose" type="button" className="dialog-close" title={t("watermarkDialog.close.title")} aria-label={t("convertNotes.close.label")}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="dialog-body">
          <fieldset className="settings-section" aria-labelledby="convertNotesTitle">
            {CONVERSIONS.map((choice) => (
              <ConversionChoice key={choice.value} value={choice.value} label={choice.label} />
            ))}
          </fieldset>
          <label className="dialog-check" title={selectionTitle ?? undefined}>
            <input
              id="convertNotesSelection"
              type="checkbox"
              checked={selectionOnly}
              disabled={selectionDisabled}
              onChange={(event) => convertNotesSlice.set(scope, { selectionOnly: event.currentTarget.checked })}
            />
            <span>{t("convertNotes.selectionOnly")}</span>
          </label>
        </div>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button id="convertNotesCancel" type="button" className="dialog-button" onClick={() => modal.close()}>
              {t("watermarkDialog.cancel")}
            </button>
            <button id="convertNotesApply" type="button" className="dialog-button dialog-button-primary" onClick={() => noteHandlers(scope).applyConvert()}>
              {t("convertNotes.apply")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
