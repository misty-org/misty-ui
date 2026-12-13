// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { tocHooks, tocUpdateSlice } from "../src/toc_commands";

const MODES = [
  { value: "pageNumbers", label: "toc.update.pageNumbers" },
  { value: "entire", label: "toc.update.entire" },
] as const;

function ModeRadio({ value, label, checked, onPick }: { value: string; label: string; checked: boolean; onPick: () => void }) {
  const { t } = useT();
  const ref = useElementRef<HTMLInputElement>(`tocUpdateMode:${value}`);
  return (
    <label className="dialog-check">
      <input ref={ref} type="radio" name="tocUpdateMode" value={value} checked={checked} onChange={onPick} />
      <span>{t(label)}</span>
    </label>
  );
}

/** `editor.html` line 3953: Update table of contents, its choice in `tocUpdateSlice` (`toc_commands.ts`). */
export function TocUpdateDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("tocUpdate");
  const mode = useSlice(tocUpdateSlice, (state) => state.mode);
  const hooks = tocHooks(scope);
  return (
    <div id="tocUpdateDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="tocUpdateTitle" aria-describedby="tocUpdateDescription" {...overlay}>
      <section className="dialog-card dialog-card-compact">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="tocUpdateTitle">{t("toc.update.title")}</h2>
              <p id="tocUpdateDescription">{t("toc.update.descriptionShort")}</p>
            </div>
          </div>
          <button id="tocUpdateClose" type="button" className="dialog-close" title={t("watermarkDialog.close.title")} aria-label={t("toc.update.close.label")} onClick={() => hooks.updateClose?.()}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <form
          id="tocUpdateForm"
          className="dialog-body"
          onSubmit={(event) => {
            event.preventDefault();
            hooks.updateSubmit?.();
          }}
        >
          <fieldset className="dialog-group" aria-label={t("toc.update.title")}>
            {MODES.map((option) => (
              <ModeRadio key={option.value} value={option.value} label={option.label} checked={mode === option.value} onPick={() => tocUpdateSlice.set(scope, { mode: option.value })} />
            ))}
          </fieldset>
        </form>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button id="tocUpdateCancel" type="button" className="dialog-button" onClick={() => hooks.updateClose?.()}>
              {t("watermarkDialog.cancel")}
            </button>
            <button type="submit" form="tocUpdateForm" className="dialog-button dialog-button-primary">
              {t("toc.update.apply")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
