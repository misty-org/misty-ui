// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { pictureUrlActions, pictureUrlSlice } from "../src/picture_url_dialog";
import { useElementRef, useScope, useSlice } from "../src/scope";

/** `editor.html` line 3379: Insert ▸ Picture from URL, from `pictureUrlSlice` (`picture_url_dialog.ts`). */
export function PictureUrlDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("pictureUrl");
  const input = useElementRef<HTMLInputElement>("pictureUrlInput");
  const url = useSlice(pictureUrlSlice, (state) => state.url);
  const status = useSlice(pictureUrlSlice, (state) => state.status);
  const statusKind = useSlice(pictureUrlSlice, (state) => state.statusKind);
  const busy = useSlice(pictureUrlSlice, (state) => state.busy);
  const progress = useSlice(pictureUrlSlice, (state) => state.progress);
  return (
    <div id="pictureUrlDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="pictureUrlTitle" aria-describedby="pictureUrlDescription" {...overlay}>
      <section className="dialog-card dialog-card-compact">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="pictureUrlTitle">{t("pictureUrlDialog.title")}</h2>
              <p id="pictureUrlDescription">{t("pictureUrlDialog.descriptionShort")}</p>
            </div>
          </div>
          <button id="pictureUrlClose" type="button" className="dialog-close" title={t("pictureUrlDialog.close.title")} aria-label={t("pictureUrlDialog.close.label")} onClick={() => pictureUrlActions(scope).cancel()}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="dialog-body">
          <label className="dialog-field field-wide">
            {t("pictureUrlDialog.address")}
            <input
              ref={input}
              id="pictureUrlInput"
              type="url"
              inputMode="url"
              maxLength={2048}
              autoComplete="off"
              spellCheck="false"
              placeholder={t("pictureUrlDialog.address.placeholder")}
              value={url}
              disabled={busy}
              onChange={(event) => pictureUrlSlice.set(scope, { url: event.currentTarget.value })}
            />
          </label>
          <progress id="pictureUrlProgress" className="dialog-progress" max="1" hidden={!busy} value={progress ?? undefined} />
          <p id="pictureUrlStatus" className="dialog-field-note" role="status" aria-live="polite" data-kind={statusKind}>
            {status}
          </p>
        </div>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button id="pictureUrlCancel" type="button" className="dialog-button" onClick={() => pictureUrlActions(scope).cancel()}>
              {t("pictureUrlDialog.cancel")}
            </button>
            <button id="pictureUrlInsert" type="button" className="dialog-button dialog-button-primary" disabled={busy} onClick={() => pictureUrlActions(scope).submit()}>
              {t("pictureUrlDialog.insert")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
