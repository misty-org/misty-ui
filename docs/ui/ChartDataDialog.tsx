// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useModal, useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { chartCellRef, chartDataHandlers, chartDataSlice, valueAt, type ChartGridView } from "../src/chart_data";

/** One field of the grid: row -1 is the series names, column -1 the row names, the rest the values. */
function ChartCell({ r, c, label, grid }: { r: number; c: number; label: string; grid: ChartGridView }) {
  const scope = useScope();
  const ref = useElementRef<HTMLInputElement>(chartCellRef(r, c));
  const value = useSlice(chartDataSlice, (state) => valueAt(state.values, r, c));
  const invalid = useSlice(chartDataSlice, (state) => state.invalid?.r === r && state.invalid?.c === c);
  const numeric = (r >= 0 && c >= 0) || (c === -1 && r >= 0 && grid.xValues);
  const handlers = () => chartDataHandlers(scope);
  return (
    <input
      ref={ref}
      type="text"
      value={value}
      data-row={r}
      data-col={c}
      spellCheck={false}
      autoComplete="off"
      aria-label={label}
      aria-invalid={invalid ? "true" : undefined}
      inputMode={numeric ? "decimal" : undefined}
      className={numeric ? "chart-cell-number" : undefined}
      maxLength={!numeric && grid.titleLimit ? grid.titleLimit : undefined}
      readOnly={!grid.editable}
      onChange={(event) => handlers()?.change(r, c, event.currentTarget.value)}
      onFocus={() => handlers()?.focus(r, c)}
      onBlur={() => handlers()?.blur(r, c)}
      onKeyDown={(event) => handlers()?.keyDown(event, r, c)}
      onPaste={(event) => handlers()?.paste(event, r, c)}
    />
  );
}

/** A remove button in the grid's head or a row's tail. */
function GridButton({ label, title, disabled, onClick }: { label: string; title: string; disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" className="chart-grid-btn" aria-label={label} title={title} disabled={disabled} onClick={onClick}>
      <span className="ms" aria-hidden="true">close</span>
    </button>
  );
}

/** Chart Design ▸ Edit Data (`chart_data.ts`), from `chartDataSlice`. */
export function ChartDataDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("chartData");
  const modal = useModal("chartData");
  const done = useElementRef<HTMLButtonElement>("chartDataDone");
  const note = useSlice(chartDataSlice, (state) => state.note);
  const noteError = useSlice(chartDataSlice, (state) => state.noteError);
  const reason = useSlice(chartDataSlice, (state) => state.reason);
  const refusal = useSlice(chartDataSlice, (state) => state.refusal);
  const grid = useSlice(chartDataSlice, (state) => state.grid);
  const addRowDisabled = useSlice(chartDataSlice, (state) => state.addRowDisabled);
  const addRowTitle = useSlice(chartDataSlice, (state) => state.addRowTitle);
  const addSeriesDisabled = useSlice(chartDataSlice, (state) => state.addSeriesDisabled);
  const addSeriesTitle = useSlice(chartDataSlice, (state) => state.addSeriesTitle);
  const handlers = () => chartDataHandlers(scope);
  return (
    <div id="chartDataDialog" className="dialog-overlay chart-data-overlay" role="dialog" aria-modal="true" aria-labelledby="chartDataTitle" aria-describedby="chartDataDescription" {...overlay}>
      <section className="dialog-card dialog-card-wide chart-data-card">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="chartDataTitle">{t("chart.dataTitle")}</h2>
              <p id="chartDataDescription">{t("chart.dataHint")}</p>
            </div>
          </div>
          <button type="button" className="dialog-close" title={t("chart.closeData")} aria-label={t("chart.closeData")} onClick={() => modal.close("done")}>
            <span className="ms" aria-hidden="true">close</span>
          </button>
        </header>
        <div className="dialog-body chart-data-body">
          <p className={`chart-data-reason${refusal ? " is-refusal" : ""}`} hidden={!reason}>
            {reason}
          </p>
          <div className="chart-grid-scroll">
            {grid ? (
              <table className="chart-grid">
                <thead>
                  <tr>
                    <th scope="col" className="chart-grid-corner">{grid.corner}</th>
                    {grid.heads.map((head, c) => (
                      <th key={c} scope="col">
                        <div className="chart-grid-head">
                          <ChartCell r={-1} c={c} label={head.label} grid={grid} />
                          <GridButton label={head.removeLabel} title={head.removeTitle} disabled={head.removeDisabled} onClick={() => handlers()?.removeSeries(c)} />
                        </div>
                      </th>
                    ))}
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {grid.rows.map((row, r) => (
                    <tr key={r}>
                      <th scope="row">
                        <ChartCell r={r} c={-1} label={row.label} grid={grid} />
                      </th>
                      {row.cells.map((label, c) => (
                        <td key={c}>
                          <ChartCell r={r} c={c} label={label} grid={grid} />
                        </td>
                      ))}
                      <td className="chart-grid-tail">
                        <GridButton label={row.removeLabel} title={row.removeTitle} disabled={row.removeDisabled} onClick={() => handlers()?.removeRow(r)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : null}
          </div>
          <div className="chart-grid-actions">
            <button type="button" className="dialog-button" disabled={addRowDisabled} title={addRowTitle} onClick={() => handlers()?.addRow()}>
              {t("chart.addRow")}
            </button>
            <button type="button" className="dialog-button" disabled={addSeriesDisabled} title={addSeriesTitle} onClick={() => handlers()?.addSeries()}>
              {t("chart.addSeries")}
            </button>
          </div>
          <p className={`chart-data-note${noteError ? " error" : ""}`} role="status" aria-live="polite">
            {note}
          </p>
        </div>
        <footer className="dialog-foot">
          <span className="dialog-note">{t("chart.dataUndoNote")}</span>
          <div className="dialog-actions">
            <button ref={done} type="button" className="dialog-button dialog-button-primary" onClick={() => modal.close("done")}>
              {t("chart.done")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
