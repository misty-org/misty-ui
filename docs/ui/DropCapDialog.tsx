// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { dropCapActions, dropCapSlice } from "../src/drop_cap";
import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";

const MODES = [
  { mode: "none", label: "lineNumbersMenu.none" },
  { mode: "drop", label: "dropCap.dropped" },
  { mode: "margin", label: "dropCap.inMargin" },
] as const;

function ModeChoice({ mode, label }: { mode: string; label: string }) {
  const { t } = useT();
  const scope = useScope();
  const picked = useSlice(dropCapSlice, (state) => state.mode);
  const ref = useElementRef<HTMLInputElement>(`dropCapMode:${mode}`);
  return (
    <label className="drop-cap-choice">
      <input ref={ref} type="radio" name="dropCapMode" value={mode} checked={picked === mode} onChange={() => dropCapSlice.set(scope, { mode })} />
      <span className="drop-cap-sample" data-mode={mode} aria-hidden="true">
        <b>A</b>
        <i />
      </span>
      <span>{t(label)}</span>
    </label>
  );
}

/** `editor.html` line 3767: Insert ▸ Drop Cap, from `dropCapSlice` (`drop_cap.ts`). */
export function DropCapDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("dropCap");
  const mode = useSlice(dropCapSlice, (state) => state.mode);
  const lines = useSlice(dropCapSlice, (state) => state.lines);
  return (
    <div id="dropCapDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="dropCapTitle" aria-describedby="dropCapDescription" {...overlay}>
      <section className="dialog-card dialog-card-compact drop-cap-dialog">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="dropCapTitle">{t("dropCap.name")}</h2>
              <p id="dropCapDescription">{t("dropCap.description")}</p>
            </div>
          </div>
          <button id="dropCapClose" type="button" className="dialog-close" title={t("watermarkDialog.close.title")} aria-label={t("dropCap.close.label")} onClick={() => dropCapActions(scope).close()}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <form
          id="dropCapForm"
          className="dialog-body drop-cap-body"
          onSubmit={(event) => {
            event.preventDefault();
            dropCapActions(scope).submit();
          }}
        >
          <fieldset className="dialog-group" aria-label={t("dropCap.name")}>
            <div className="drop-cap-options">
              {MODES.map((choice) => (
                <ModeChoice key={choice.mode} mode={choice.mode} label={choice.label} />
              ))}
            </div>
          </fieldset>
          <label className="dialog-field drop-cap-lines">
            {t("dropCap.lines")}
            <input
              id="dropCapLines"
              type="number"
              min="1"
              max="10"
              step="1"
              inputMode="numeric"
              value={lines}
              disabled={mode === "none"}
              onChange={(event) => dropCapSlice.set(scope, { lines: event.currentTarget.value })}
            />
          </label>
        </form>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button id="dropCapCancel" type="button" className="dialog-button" onClick={() => dropCapActions(scope).close()}>
              {t("watermarkDialog.cancel")}
            </button>
            <button type="submit" form="dropCapForm" className="dialog-button dialog-button-primary">
              {t("watermarkDialog.apply")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
