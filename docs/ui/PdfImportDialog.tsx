// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useModalOverlay } from "../src/modal";
import { pdfImportHooks, pdfImportSlice } from "../src/pdf_import";
import { useElementRef, useScope, useSlice } from "../src/scope";

/** The PDF import dialog (`pdf_import.ts`, which upstream built at run time and appended to the body), from
 *  `pdfImportSlice`. */
export function PdfImportDialog() {
  const scope = useScope();
  const hooks = pdfImportHooks(scope);
  const overlay = useModalOverlay("pdfImport");
  const state = useSlice(pdfImportSlice, (s) => s);
  const bar = state.bar;
  return (
    <div
      {...overlay}
      id="pdfImportDialog"
      className="dialog-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdfImportDialogTitle"
      aria-describedby="pdfImportDialogDescription"
      data-mode={state.mode}
      onWheel={(e) => hooks.wheel(e.nativeEvent)}
    >
      <section ref={useElementRef("pdfImportDialogCard")} className="dialog-card dialog-card-compact pdf-import-dialog">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="pdfImportDialogTitle">{state.title}</h2>
            </div>
          </div>
          <button id="pdfImportDialogClose" type="button" className="dialog-close" aria-label={state.closeLabel} title={state.closeTitle} onClick={() => hooks.close()}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="dialog-body pdf-import-body">
          {/* The intro is a sentence, so it opens the BODY rather than wrapping under
              the title: a description is one line (`docs/184` D1, audit DIALOGS-13). */}
          <p id="pdfImportDialogDescription" className="pdf-import-intro">
            {state.description}
          </p>
          <div
            id="pdfImportDialogBar"
            className="pdf-import-bar"
            role="progressbar"
            aria-labelledby="pdfImportDialogTitle"
            aria-valuemin={0}
            aria-valuemax={bar.max ?? undefined}
            aria-valuenow={bar.now ?? undefined}
            aria-valuetext={bar.text ?? undefined}
            data-state={bar.state}
            data-phase={bar.phase ?? undefined}
          >
            <div className="pdf-import-fill" style={bar.fill ? { inlineSize: bar.fill } : undefined} />
          </div>
          <p id="pdfImportDialogCount" className="pdf-import-count">
            {state.count}
          </p>
          <p id="pdfImportDialogPhase" className="pdf-import-phase" aria-live="polite">
            {state.phase}
          </p>
          {/* "Keep exact page layout": a native checkbox, so it is keyboard and
              screen-reader operable as it is, described by its hint. */}
          <div className="pdf-import-layout" hidden={!state.choosing}>
            <input
              id="pdfImportDialogKeepLayout"
              type="checkbox"
              aria-describedby="pdfImportDialogKeepLayoutHint"
              checked={state.keepChecked}
              disabled={state.keepDisabled}
              onChange={(e) => pdfImportSlice.set(scope, { keepChecked: e.currentTarget.checked })}
            />
            <label id="pdfImportDialogKeepLayoutLabel" htmlFor="pdfImportDialogKeepLayout">
              {state.keepLabel}
            </label>
            <p id="pdfImportDialogKeepLayoutHint" className="pdf-import-phase">
              {state.keepHint}
            </p>
          </div>
        </div>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button ref={useElementRef<HTMLButtonElement>("pdfImportDialogCancel")} id="pdfImportDialogCancel" type="button" className="dialog-button" disabled={state.cancelDisabled} onClick={() => hooks.cancel()}>
              {state.cancelText}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
