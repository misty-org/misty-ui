// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import type { CSSProperties } from "react";
import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { BORDER_PRESETS, borderEdgeRef, penCss, presetOf, tableBordersLocal, tableBordersSlice, type BorderLine } from "../src/table_borders_dialog";
import { BORDER_STYLES, BORDER_WEIGHTS_EIGHTH_POINTS, DEFAULT_BORDER_STYLE, DEFAULT_BORDER_WEIGHT_EIGHTH_POINTS, borderWeightLabel } from "../src/table_cell_chrome";

const EDGES: ReadonlyArray<{ line: BorderLine; className: string }> = [
  { line: "top", className: "tbp-edge tbp-top" },
  { line: "bottom", className: "tbp-edge tbp-bottom" },
  { line: "left", className: "tbp-edge tbp-left" },
  { line: "right", className: "tbp-edge tbp-right" },
  { line: "insideH", className: "tbp-edge tbp-inside-h" },
  { line: "insideV", className: "tbp-edge tbp-inside-v" },
];

const STYLE_OPTIONS = ["single", "double", "dotted", "dashed", "dotDash", "dotDotDash"] as const;

/** Presses keep the document's selection, as `onButton` does. */
const keep = (event: { preventDefault(): void }) => event.preventDefault();

function EdgeButton({ line, className, css }: { line: BorderLine; className: string; css: string }) {
  const { t } = useT();
  const scope = useScope();
  const ref = useElementRef<HTMLButtonElement>(borderEdgeRef(line));
  const state = useSlice(tableBordersSlice, (s) => s.edges[line]);
  const vertical = line === "left" || line === "right" || line === "insideV";
  const mark: CSSProperties = vertical ? { borderLeft: state === "off" ? undefined : css } : { borderTop: state === "off" ? undefined : css };
  return (
    <button
      ref={ref}
      type="button"
      className={className}
      data-border-line={line}
      aria-label={t(`tableBordersDialog.line.${line}`)}
      aria-pressed={state === "mixed" ? "mixed" : state === "on"}
      disabled={state === "unavailable"}
      hidden={state === "unavailable"}
      onMouseDown={keep}
      onClick={(event) => {
        event.preventDefault();
        tableBordersLocal(scope).toggleEdge(line);
      }}
    >
      <span style={mark} data-state={state} />
    </button>
  );
}

/** `editor.html` line 3197: Table ▸ Borders and shading, from `tableBordersSlice` (`table_borders_dialog.ts`). */
export function TableBordersDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("tableBorders");
  const state = useSlice(tableBordersSlice, (s) => s);
  const scopeRef = useElementRef<HTMLSelectElement>("tableBordersScope");
  const local = tableBordersLocal(scope);
  const set = (patch: Partial<typeof state>) => tableBordersSlice.set(scope, patch);
  const css = penCss({
    style: BORDER_STYLES.includes(state.style) ? state.style : DEFAULT_BORDER_STYLE,
    size: Number(state.width) || DEFAULT_BORDER_WEIGHT_EIGHTH_POINTS,
    color: state.color || "#000000",
  });
  const current = presetOf(state.edges);
  const cancel = (event: { preventDefault(): void }) => {
    event.preventDefault();
    local.cancel();
  };
  return (
    <div id="tableBordersDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="tableBordersTitle" aria-describedby="tableBordersDescription" {...overlay}>
      <section className="dialog-card dialog-card-compact">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="tableBordersTitle">{t("tableBordersDialog.title")}</h2>
              <p id="tableBordersDescription">{t("tableBordersDialog.description")}</p>
            </div>
          </div>
          <button type="button" className="dialog-close" data-dialog-cancel="" title={t("watermarkDialog.close.title")} aria-label={t("tableBordersDialog.close.label")} onMouseDown={keep} onClick={cancel}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="dialog-body">
          <div className="chip-row table-borders-presets" role="group" aria-label={t("tableBordersDialog.presets.label")}>
            {BORDER_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                className="chip-btn"
                data-border-preset={preset}
                aria-pressed={preset === current}
                onMouseDown={keep}
                onClick={(event) => {
                  event.preventDefault();
                  local.preset(preset);
                }}
              >
                {t(`tableBordersDialog.preset.${preset}`)}
              </button>
            ))}
          </div>
          <div className="table-borders-layout">
            <div
              id="tableBordersPreview"
              className="table-borders-preview"
              role="group"
              aria-label={t("tableBordersDialog.preview.label")}
              style={{ "--table-borders-fill": state.noFill ? "transparent" : state.fill } as CSSProperties}
            >
              <span className="tbp-cells" aria-hidden="true">
                <span />
                <span />
                <span />
                <span />
              </span>
              {EDGES.map(({ line, className }) => (
                <EdgeButton key={line} line={line} className={className} css={css} />
              ))}
            </div>
            <div className="table-borders-pen">
              <label className="dialog-field">
                {t("tableBordersDialog.style")}
                <select id="tableBordersStyle" className="dialog-select" value={state.style} onChange={(event) => set({ style: event.currentTarget.value })}>
                  {STYLE_OPTIONS.map((value) => (
                    <option key={value} value={value}>
                      {t(`borderStyle.${value}`)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="dialog-field">
                {t("tableBordersDialog.width")}
                <select id="tableBordersWidth" className="dialog-select" value={state.width} onChange={(event) => set({ width: event.currentTarget.value })}>
                  {BORDER_WEIGHTS_EIGHTH_POINTS.map((eighths) => (
                    <option key={eighths} value={String(eighths)}>
                      {borderWeightLabel(eighths)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="dialog-field">
                {t("tableBordersDialog.color")}
                <input id="tableBordersColor" type="color" value={state.color} onChange={(event) => set({ color: event.currentTarget.value })} />
              </label>
              <label className="dialog-field">
                {t("tableBordersDialog.applyTo")}
                <select
                  ref={scopeRef}
                  id="tableBordersScope"
                  className="dialog-select"
                  value={state.scope}
                  onChange={(event) => {
                    set({ scope: event.currentTarget.value });
                    local.scopeChanged();
                  }}
                >
                  <option value="table">{t("tableBordersDialog.scope.table")}</option>
                  <option value="cells">{t("tableBordersDialog.scope.cells")}</option>
                </select>
              </label>
            </div>
          </div>
          <div className="dialog-field-grid">
            <label className="dialog-field">
              {t("tableBordersDialog.shading")}
              <input id="tableBordersFill" type="color" value={state.fill} disabled={state.noFill} onChange={(event) => set({ fill: event.currentTarget.value })} />
            </label>
            <label className="dialog-check">
              <input id="tableBordersNoFill" type="checkbox" checked={state.noFill} onChange={(event) => set({ noFill: event.currentTarget.checked })} />
              <span>{t("tableBordersDialog.noFill")}</span>
            </label>
          </div>
        </div>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button type="button" className="dialog-button" data-dialog-cancel="" onMouseDown={keep} onClick={cancel}>
              {t("watermarkDialog.cancel")}
            </button>
            <button
              type="button"
              className="dialog-button dialog-button-primary"
              data-dialog-apply=""
              onMouseDown={keep}
              onClick={(event) => {
                event.preventDefault();
                local.apply();
              }}
            >
              {t("tableBordersDialog.apply")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
