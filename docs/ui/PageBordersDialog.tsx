// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { pageBordersHooks, pageBordersSlice, type EdgeName } from "../src/page_borders";

const EDGE_LABELS: Readonly<Record<EdgeName, string>> = {
  top: "pageBordersDialog.top",
  bottom: "pageBordersDialog.bottom",
  start: "pageBordersDialog.left",
  end: "pageBordersDialog.right",
};

const STYLE_LABELS: Readonly<Record<string, string>> = {
  single: "pageBordersDialog.styleSingle",
  double: "pageBordersDialog.styleDouble",
  dotted: "pageBordersDialog.styleDotted",
  dashed: "pageBordersDialog.styleDashed",
  dotDash: "pageBordersDialog.styleDotDash",
  triple: "pageBordersDialog.styleTriple",
  thick: "pageBordersDialog.styleThick",
  wave: "pageBordersDialog.styleWave",
};

/** `editor.html` line 2315: Layout ▸ Page borders, from `pageBordersSlice` (`page_borders.ts`). */
export function PageBordersDialog() {
  const { t, n } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("pageBorders");
  const topRef = useElementRef<HTMLInputElement>("pageBordersTop");
  const spacingRef = useElementRef<HTMLInputElement>("pageBordersSpacing");
  const edges = useSlice(pageBordersSlice, (s) => s.edges);
  const styles = useSlice(pageBordersSlice, (s) => s.styles);
  const style = useSlice(pageBordersSlice, (s) => s.style);
  const widths = useSlice(pageBordersSlice, (s) => s.widths);
  const width = useSlice(pageBordersSlice, (s) => s.width);
  const color = useSlice(pageBordersSlice, (s) => s.color);
  const spacing = useSlice(pageBordersSlice, (s) => s.spacing);
  const display = useSlice(pageBordersSlice, (s) => s.display);
  const offsetFrom = useSlice(pageBordersSlice, (s) => s.offsetFrom);
  const applyTo = useSlice(pageBordersSlice, (s) => s.applyTo);
  const several = useSlice(pageBordersSlice, (s) => s.several);
  const hooks = pageBordersHooks(scope);
  const setEdge = (name: EdgeName, checked: boolean) => pageBordersSlice.set(scope, (s) => ({ edges: { ...s.edges, [name]: checked } }));
  return (
    <div id="pageBordersDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="pageBordersTitle" aria-describedby="pageBordersDescription" {...overlay}>
      <section className="dialog-card page-borders-dialog">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="pageBordersTitle">{t("pageBordersDialog.title")}</h2>
              <p id="pageBordersDescription">{t("pageBordersDialog.description")}</p>
            </div>
          </div>
          <button id="pageBordersClose" type="button" className="dialog-close" title={t("pageBordersDialog.close.title")} aria-label={t("pageBordersDialog.close.label")} onClick={() => hooks.close("cancel")}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="dialog-body">
          <fieldset className="dialog-group page-borders-edges">
            <legend>{t("pageBordersDialog.edges")}</legend>
            <label className="dialog-check">
              <input ref={topRef} id="pageBordersTop" type="checkbox" checked={edges.top} onChange={(e) => setEdge("top", e.currentTarget.checked)} />
              <span>{t(EDGE_LABELS.top)}</span>
            </label>
            <label className="dialog-check">
              <input id="pageBordersBottom" type="checkbox" checked={edges.bottom} onChange={(e) => setEdge("bottom", e.currentTarget.checked)} />
              <span>{t(EDGE_LABELS.bottom)}</span>
            </label>
            <label className="dialog-check">
              <input id="pageBordersLeft" type="checkbox" checked={edges.start} onChange={(e) => setEdge("start", e.currentTarget.checked)} />
              <span>{t(EDGE_LABELS.start)}</span>
            </label>
            <label className="dialog-check">
              <input id="pageBordersRight" type="checkbox" checked={edges.end} onChange={(e) => setEdge("end", e.currentTarget.checked)} />
              <span>{t(EDGE_LABELS.end)}</span>
            </label>
          </fieldset>
          <div className="dialog-field-grid">
            <label className="dialog-field">
              {t("pageBordersDialog.style")}
              <select id="pageBordersStyle" className="dialog-select" value={style} onChange={(e) => pageBordersSlice.set(scope, { style: e.currentTarget.value })}>
                {styles.map((token) => (
                  <option key={token} value={token}>
                    {STYLE_LABELS[token] ? t(STYLE_LABELS[token]) : token}
                  </option>
                ))}
              </select>
            </label>
            <label className="dialog-field">
              {t("pageBordersDialog.width")}
              {/* Width options are numbers and a unit symbol, identical in every language
                  but for the digits, so they are written from script in the locale's own. */}
              <select id="pageBordersWidth" className="dialog-select" value={width} onChange={(e) => pageBordersSlice.set(scope, { width: e.currentTarget.value })}>
                {widths.map((size) => (
                  <option key={size} value={String(size)}>{`${n(size / 8, { maximumFractionDigits: 2 })} pt`}</option>
                ))}
              </select>
            </label>
            <label className="dialog-field">
              {t("pageBordersDialog.color")}
              <input id="pageBordersColor" type="color" value={color} onChange={(e) => pageBordersSlice.set(scope, { color: e.currentTarget.value })} />
            </label>
          </div>
          <div className="dialog-field-grid">
            <label className="dialog-field">
              {t("pageBordersDialog.showOn")}
              <select id="pageBordersDisplay" className="dialog-select" value={display} onChange={(e) => pageBordersSlice.set(scope, { display: e.currentTarget.value })}>
                <option value="allPages">{t("pageBordersDialog.allPages")}</option>
                <option value="firstPage">{t("pageBordersDialog.firstPage")}</option>
                <option value="notFirstPage">{t("pageBordersDialog.notFirstPage")}</option>
              </select>
            </label>
            <label className="dialog-field">
              {t("pageBordersDialog.measureFrom")}
              <select id="pageBordersOffsetFrom" className="dialog-select" value={offsetFrom} onChange={(e) => hooks.setOffsetFrom(e.currentTarget.value)}>
                <option value="page">{t("pageBordersDialog.pageEdge")}</option>
                <option value="text">{t("pageBordersDialog.text")}</option>
              </select>
            </label>
            <label className="dialog-field">
              {t("pageBordersDialog.spacing")}
              <input ref={spacingRef} id="pageBordersSpacing" type="number" inputMode="numeric" min="0" max="31" step="1" value={spacing} onChange={(e) => hooks.setSpacing(e.currentTarget.value)} />
            </label>
          </div>
          <label id="pageBordersApplyToField" className="dialog-field" hidden={!several}>
            {t("pageBordersDialog.applyTo")}
            <select id="pageBordersApplyTo" className="dialog-select" value={applyTo} onChange={(e) => pageBordersSlice.set(scope, { applyTo: e.currentTarget.value })}>
              <option value="document">{t("pageBordersDialog.wholeDocument")}</option>
              <option value="section">{t("pageBordersDialog.thisSection")}</option>
            </select>
          </label>
          <p className="dialog-field-note">{t("pageBordersDialog.note")}</p>
        </div>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button type="button" id="pageBordersCancel" className="dialog-button" onClick={() => hooks.close("cancel")}>
              {t("pageBordersDialog.cancel")}
            </button>
            {" "}
            <button type="button" id="pageBordersApply" className="dialog-button dialog-button-primary" onClick={() => hooks.apply()}>
              {t("pageBordersDialog.apply")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
