// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import type { ChangeEvent, FormEvent } from "react";
import { useT } from "../src/localize";
import { useModal, useModalOverlay } from "../src/modal";
import { objectLayoutFieldRef, objectLayoutLocal, objectLayoutSlice, type Side } from "../src/object_layout_options";
import { useElementRef, useScope, useSlice } from "../src/scope";

/** A distance field's ref, value and change, from `objectLayoutSlice`. */
function useDistance(side: Side) {
  const scope = useScope();
  const ref = useElementRef<HTMLInputElement>(objectLayoutFieldRef(side));
  const value = useSlice(objectLayoutSlice, (state) => state[side]);
  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    const patch: Partial<Record<Side, string>> = {};
    patch[side] = event.currentTarget.value;
    objectLayoutSlice.set(scope, patch);
  };
  return { ref, value, onChange };
}

/** `editor.html` line 4249: Layout ▸ More layout options, from `objectLayoutSlice` (`object_layout_options.ts`). */
export function ObjectLayoutDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("objectLayout");
  const modal = useModal("objectLayout");
  const moveWithText = useSlice(objectLayoutSlice, (state) => state.moveWithText);
  const allowOverlap = useSlice(objectLayoutSlice, (state) => state.allowOverlap);
  const note = useSlice(objectLayoutSlice, (state) => state.note);
  const top = useDistance("top");
  const bottom = useDistance("bottom");
  const left = useDistance("left");
  const right = useDistance("right");
  const onSubmit = (event: FormEvent<HTMLFormElement>) => objectLayoutLocal(scope).submit?.(event.nativeEvent);
  return (
    <div id="objectLayoutDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="objectLayoutTitle" aria-describedby="objectLayoutDescription" {...overlay}>
      <section className="dialog-card dialog-card-compact object-dialog">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="objectLayoutTitle">{t("objectLayoutDialog.title")}</h2>
              <p id="objectLayoutDescription">{t("objectLayoutDialog.descriptionShort")}</p>
            </div>
          </div>
          <button id="objectLayoutClose" type="button" className="dialog-close" title={t("altTextDialog.close.title")} aria-label={t("objectLayoutDialog.close.label")} onClick={() => modal.close()}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <form id="objectLayoutForm" className="dialog-body object-dialog-body" onSubmit={onSubmit}>
          <p className="caption-preview-label">{t("objectLayoutDialog.distance")}</p>
          <div className="caption-pair">
            <label className="dialog-field">
              {t("pageBordersDialog.top")}
              <input id="objectLayoutTop" type="number" min="0" max="1584" step="0.5" inputMode="decimal" {...top} />
            </label>
            <label className="dialog-field">
              {t("pageBordersDialog.bottom")}
              <input id="objectLayoutBottom" type="number" min="0" max="1584" step="0.5" inputMode="decimal" {...bottom} />
            </label>
            <label className="dialog-field">
              {t("pageBordersDialog.left")}
              <input id="objectLayoutLeft" type="number" min="0" max="1584" step="0.5" inputMode="decimal" {...left} />
            </label>
            <label className="dialog-field">
              {t("pageBordersDialog.right")}
              <input id="objectLayoutRight" type="number" min="0" max="1584" step="0.5" inputMode="decimal" {...right} />
            </label>
          </div>
          <label className="dialog-check">
            <input id="objectLayoutMove" type="checkbox" checked={moveWithText} onChange={(event) => objectLayoutSlice.set(scope, { moveWithText: event.currentTarget.checked })} />
            <span>{t("objectLayoutDialog.moveWithText")}</span>
          </label>
          <label className="dialog-check">
            <input id="objectLayoutOverlap" type="checkbox" checked={allowOverlap} onChange={(event) => objectLayoutSlice.set(scope, { allowOverlap: event.currentTarget.checked })} />
            <span>{t("objectLayoutDialog.allowOverlap")}</span>
          </label>
          <p id="objectLayoutNote" className="dialog-field-note" role="status" aria-live="polite">
            {note}
          </p>
        </form>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button id="objectLayoutCancel" type="button" className="dialog-button" onClick={() => modal.close()}>
              {t("altTextDialog.cancel")}
            </button>
            <button id="objectLayoutApply" type="submit" form="objectLayoutForm" className="dialog-button dialog-button-primary">
              {t("altTextDialog.apply")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
