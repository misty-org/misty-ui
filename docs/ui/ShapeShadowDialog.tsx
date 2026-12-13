// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import type { ChangeEvent } from "react";
import { useT } from "../src/localize";
import { useModal, useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { shadowFieldRef, shapeShadowHooks, shapeShadowSlice, type ShadowField } from "../src/shape_shadow";

/** `editor.html` line 4285: Shape Effects ▸ Shadow ▸ Shadow options, from `shapeShadowSlice` (`shape_shadow.ts`). */
export function ShapeShadowDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("shapeShadow");
  const modal = useModal("shapeShadow");
  const form = useSlice(shapeShadowSlice, (state) => state);
  const colorRef = useElementRef<HTMLInputElement>(shadowFieldRef("color"));
  const transparencyRef = useElementRef<HTMLInputElement>(shadowFieldRef("transparency"));
  const angleRef = useElementRef<HTMLInputElement>(shadowFieldRef("angle"));
  const distanceRef = useElementRef<HTMLInputElement>(shadowFieldRef("distance"));
  const blurRef = useElementRef<HTMLInputElement>(shadowFieldRef("blur"));
  const field = (name: ShadowField) => (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.currentTarget.value;
    shapeShadowSlice.set(scope, (state) => ({ ...state, [name]: value }));
  };
  return (
    <div id="shapeShadowDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="shapeShadowTitle" aria-describedby="shapeShadowDescription" {...overlay}>
      <section className="dialog-card dialog-card-compact object-dialog">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="shapeShadowTitle">{t("shapeShadowDialog.title")}</h2>
              <p id="shapeShadowDescription">{t("shapeShadowDialog.description")}</p>
            </div>
          </div>
          <button id="shapeShadowClose" type="button" className="dialog-close" title={t("altTextDialog.close.title")} aria-label={t("shapeShadowDialog.close.label")} onClick={() => modal.close()}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <form id="shapeShadowForm" className="dialog-body object-dialog-body" onSubmit={(event) => shapeShadowHooks(scope).submit(event)}>
          <div className="caption-pair">
            <label className="dialog-field">
              {t("watermarkDialog.color")}
              <input ref={colorRef} id="shapeShadowColor" type="color" value={form.color} onChange={field("color")} />
            </label>
            <label className="dialog-field">
              {t("shapeShadowDialog.transparency")}
              <input ref={transparencyRef} id="shapeShadowTransparency" type="number" min="0" max="100" step="1" inputMode="numeric" value={form.transparency} onChange={field("transparency")} />
            </label>
            <label className="dialog-field">
              {t("shapeShadowDialog.angle")}
              <input ref={angleRef} id="shapeShadowAngle" type="number" min="0" max="359" step="1" inputMode="numeric" value={form.angle} onChange={field("angle")} />
            </label>
            <label className="dialog-field">
              {t("shapeShadowDialog.distance")}
              <input ref={distanceRef} id="shapeShadowDistance" type="number" min="0" max="200" step="0.5" inputMode="decimal" value={form.distance} onChange={field("distance")} />
            </label>
            <label className="dialog-field">
              {t("shapeShadowDialog.blur")}
              <input ref={blurRef} id="shapeShadowBlur" type="number" min="0" max="100" step="0.5" inputMode="decimal" value={form.blur} onChange={field("blur")} />
            </label>
          </div>
          <p id="shapeShadowNote" className="dialog-field-note" role="status" aria-live="polite">
            {form.note}
          </p>
        </form>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button id="shapeShadowCancel" type="button" className="dialog-button" onClick={() => modal.close()}>
              {t("altTextDialog.cancel")}
            </button>
            <button id="shapeShadowApply" type="submit" form="shapeShadowForm" className="dialog-button dialog-button-primary">
              {t("altTextDialog.apply")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
