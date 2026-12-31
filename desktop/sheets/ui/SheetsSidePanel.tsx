// SPDX-License-Identifier: Apache-2.0

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Button } from "../../src/controls/Button";
import { OfficeSidePanel } from "../../office-chrome";
import { chromeSlice } from "../src/scope";
import { setSheetsUi, sheetsUiSlice } from "../src/sheetsUiStore";
import {
  A1,
  A1range,
  CHART_KINDS,
  LEGEND_POSITIONS,
  PIVOT_AGGREGATES,
  PIVOT_AREAS,
  TABLE_STYLES,
  closePanel,
  colName,
  commentAuthor,
  commentStamp,
  confirmModal,
  currentTable,
  draw,
  effectiveRange,
  errText,
  fmtBytes,
  invalidateGrowth,
  panelChart,
  panelPivot,
  printSheet,
  readThread,
  relativeTime,
  renderTabs,
  setCommentAuthor,
  sheetNameAt,
  sheetRef,
  state,
  status,
  statusError,
  tryEdit,
  usedBounds,
  wasm,
} from "../src/editor.core";
import { applyChart, currentChart, refreshChartPanel } from "../src/editor.charts";
import { applyPivot, currentPivot, pivotAdd, pivotFieldIsNumeric, pivotPlacement, refreshPivotPanel } from "../src/editor.pivot";
import { convertTableToRange, refreshTablePanel } from "../src/editor.dialogs";

const fieldCls =
  "h-7 w-full rounded border border-[var(--misty-theme-border)] bg-[var(--misty-theme-card)] px-2 text-xs text-[var(--misty-theme-text)]";
const labelCls = "block text-[11px] font-medium text-[var(--misty-theme-text-muted)]";

function DvPanel() {
  const r = effectiveRange();
  const [kind, setKind] = useState("list");
  const [op, setOp] = useState("between");
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [allowBlank, setAllowBlank] = useState(true);
  const [promptTitle, setPromptTitle] = useState("");
  const [promptText, setPromptText] = useState("");
  const [errorTitle, setErrorTitle] = useState("");
  const [errorText, setErrorText] = useState("");

  const apply = () => {
    tryEdit(() => {
      wasm.session_set_validation(
        state.sheet,
        r.r0,
        r.c0,
        r.r1,
        r.c1,
        kind,
        op,
        a,
        b,
        allowBlank,
        errorText,
      );
      if (wasm.session_set_validation_messages) {
        wasm.session_set_validation_messages(
          state.sheet,
          r.r0,
          r.c0,
          r.r1,
          r.c1,
          "stop",
          [errorTitle, errorText, promptTitle, promptText],
          false,
        );
      }
    });
    status.textContent = "data validation applied";
    draw();
  };

  const clear = () => {
    tryEdit(() => wasm.session_clear_validation(state.sheet, r.r0, r.c0, r.r1, r.c1));
    status.textContent = "data validation cleared";
    draw();
  };

  return (
    <div className="space-y-3 text-xs">
      <div>
        <div className={labelCls}>Apply to range</div>
        <div className="mt-0.5 font-mono text-[var(--misty-theme-text)]">{A1range(r)}</div>
      </div>
      <div className="space-y-1">
        <label className={labelCls}>Criteria</label>
        <select value={kind} onChange={(e) => setKind(e.target.value)} className={fieldCls}>
          <option value="list">List of items</option>
          <option value="whole">Whole number</option>
          <option value="decimal">Decimal</option>
          <option value="date">Date</option>
          <option value="textLength">Text length</option>
          <option value="custom">Custom formula</option>
        </select>
      </div>
      {kind !== "list" && kind !== "custom" ? (
        <div className="space-y-1">
          <label className={labelCls}>Operator</label>
          <select value={op} onChange={(e) => setOp(e.target.value)} className={fieldCls}>
            <option value="between">Between</option>
            <option value="notBetween">Not between</option>
            <option value="equal">Equal to</option>
            <option value="notEqual">Not equal to</option>
            <option value="greaterThan">Greater than</option>
            <option value="lessThan">Less than</option>
            <option value="greaterThanOrEqual">Greater than or equal</option>
            <option value="lessThanOrEqual">Less than or equal</option>
          </select>
        </div>
      ) : null}
      <div className="space-y-1">
        <label className={labelCls}>
          {kind === "list" ? "Items (comma-separated or =range)" : kind === "custom" ? "Formula" : "Minimum / Value"}
        </label>
        <input
          type="text"
          value={a}
          onChange={(e) => setA(e.target.value)}
          onKeyDown={(e) => e.stopPropagation()}
          className={fieldCls}
        />
      </div>
      {kind !== "list" && kind !== "custom" && (op === "between" || op === "notBetween") ? (
        <div className="space-y-1">
          <label className={labelCls}>Maximum</label>
          <input
            type="text"
            value={b}
            onChange={(e) => setB(e.target.value)}
            onKeyDown={(e) => e.stopPropagation()}
            className={fieldCls}
          />
        </div>
      ) : null}
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={allowBlank} onChange={(e) => setAllowBlank(e.target.checked)} />
        <span>Ignore blank cells</span>
      </label>
      <div className="space-y-1 border-t border-[var(--misty-theme-border)] pt-2">
        <label className={labelCls}>Input prompt title (optional)</label>
        <input type="text" value={promptTitle} onChange={(e) => setPromptTitle(e.target.value)} onKeyDown={(e) => e.stopPropagation()} className={fieldCls} />
        <label className={labelCls}>Input prompt text</label>
        <input type="text" value={promptText} onChange={(e) => setPromptText(e.target.value)} onKeyDown={(e) => e.stopPropagation()} className={fieldCls} />
        <label className={labelCls}>Error title (optional)</label>
        <input type="text" value={errorTitle} onChange={(e) => setErrorTitle(e.target.value)} onKeyDown={(e) => e.stopPropagation()} className={fieldCls} />
        <label className={labelCls}>Error message</label>
        <input type="text" value={errorText} onChange={(e) => setErrorText(e.target.value)} onKeyDown={(e) => e.stopPropagation()} className={fieldCls} />
      </div>
      <div className="flex gap-2 pt-1">
        <Button size="sm" variant="primary" onClick={apply}>Apply</Button>
        <Button size="sm" variant="secondary" onClick={clear}>Clear</Button>
      </div>
    </div>
  );
}

function CfPanel() {
  const r = effectiveRange();
  const [op, setOp] = useState("gt");
  const [v1, setV1] = useState("0");
  const [v2, setV2] = useState("100");
  const [fill, setFill] = useState("FDE68A");
  const [fg, setFg] = useState("1F2937");
  const [bold, setBold] = useState(false);

  const needsOne = ["gt", "lt", "eq", "between", "contains", "top", "bottom", "toppct", "bottompct", "formula"].includes(op);
  const needsTwo = op === "between";

  const apply = () => {
    const n1 = Number(v1);
    const n2 = Number(v2);
    tryEdit(() => {
      wasm.session_add_cf_styled(
        state.sheet,
        r.r0,
        r.c0,
        r.r1,
        r.c1,
        op,
        Number.isFinite(n1) ? n1 : 0,
        Number.isFinite(n2) ? n2 : 0,
        v1,
        fill,
        fg,
      );
    });
    void bold;
    status.textContent = "conditional formatting rule added";
    draw();
  };

  const clear = () => {
    tryEdit(() => wasm.session_clear_cf(state.sheet, r.r0, r.c0, r.r1, r.c1));
    status.textContent = "conditional formatting cleared";
    draw();
  };

  return (
    <div className="space-y-3 text-xs">
      <div>
        <div className={labelCls}>Apply to range</div>
        <div className="mt-0.5 font-mono text-[var(--misty-theme-text)]">{A1range(r)}</div>
      </div>
      <div className="space-y-1">
        <label className={labelCls}>Format cells if…</label>
        <select value={op} onChange={(e) => setOp(e.target.value)} className={fieldCls}>
          <option value="gt">Greater than</option>
          <option value="lt">Less than</option>
          <option value="eq">Equal to</option>
          <option value="between">Between</option>
          <option value="contains">Text contains</option>
          <option value="top">Top N</option>
          <option value="bottom">Bottom N</option>
          <option value="toppct">Top N%</option>
          <option value="bottompct">Bottom N%</option>
          <option value="above">Above average</option>
          <option value="below">Below average</option>
          <option value="duplicate">Duplicate values</option>
          <option value="unique">Unique values</option>
          <option value="colorscale">2-color scale</option>
          <option value="colorscale3">3-color scale</option>
          <option value="databar">Data bar</option>
          <option value="formula">Custom formula</option>
        </select>
      </div>
      {needsOne ? (
        <div className="space-y-1">
          <label className={labelCls}>{op === "formula" ? "Formula" : "Value"}</label>
          <input type="text" value={v1} onChange={(e) => setV1(e.target.value)} onKeyDown={(e) => e.stopPropagation()} className={fieldCls} />
        </div>
      ) : null}
      {needsTwo ? (
        <div className="space-y-1">
          <label className={labelCls}>And</label>
          <input type="text" value={v2} onChange={(e) => setV2(e.target.value)} onKeyDown={(e) => e.stopPropagation()} className={fieldCls} />
        </div>
      ) : null}
      <div className="space-y-1">
        <label className={labelCls}>Highlight preset</label>
        <div className="flex flex-wrap gap-1.5">
          {[
            ["FEE2E2", "991B1B", "Red"],
            ["FEF3C7", "92400E", "Yellow"],
            ["DCFCE7", "166534", "Green"],
            ["DBEAFE", "1E40AF", "Blue"],
          ].map(([bg, tc, name]) => (
            <button
              key={name}
              type="button"
              className={`rounded border px-2 py-1 text-[11px] font-medium ${
                fill === bg ? "border-[var(--misty-theme-text)]" : "border-[var(--misty-theme-border)]"
              }`}
              style={{ backgroundColor: `#${bg}`, color: `#${tc}` }}
              onClick={() => {
                setFill(bg);
                setFg(tc);
              }}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={bold} onChange={(e) => setBold(e.target.checked)} />
        <span>Bold text</span>
      </label>
      <div className="flex flex-wrap gap-2 pt-1">
        <Button size="sm" variant="primary" onClick={apply}>Add rule</Button>
        <Button size="sm" variant="secondary" onClick={() => setSheetsUi({ modal: { kind: "manageCf" } })}>Manage rules…</Button>
        <Button size="sm" variant="quiet" onClick={clear}>Clear</Button>
      </div>
    </div>
  );
}

function TablePanel() {
  const tbl = currentTable();
  const [name, setName] = useState(tbl?.name ?? "");

  useEffect(() => {
    setName(tbl?.name ?? "");
  }, [tbl?.name, tbl?.r0, tbl?.c0]);

  if (!tbl) {
    return (
      <p className="text-xs text-[var(--misty-theme-text-muted)]">
        Select a cell inside a table, or press Ctrl+T to create one.
      </p>
    );
  }

  return (
    <div className="space-y-3 text-xs">
      <div className="space-y-1">
        <label className={labelCls}>Table name</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => {
            const want = name.trim();
            if (!want || want === tbl.name) return;
            try {
              wasm.session_rename_table(state.sheet, tbl.r0, tbl.c0, want);
              refreshTablePanel();
              draw();
            } catch (e) {
              statusError(errText(e));
            }
          }}
          onKeyDown={(e) => e.stopPropagation()}
          className={fieldCls}
        />
      </div>
      <div className="space-y-1">
        <label className={labelCls}>Style</label>
        <select
          value={String(tbl.style || "TableStyleMedium2")}
          className={fieldCls}
          onChange={(e) => {
            try {
              const flags =
                (tbl.stripes ?? true ? 1 : 0)
                | (tbl.colStripes ? 2 : 0)
                | (tbl.firstCol ? 4 : 0)
                | (tbl.lastCol ? 8 : 0);
              wasm.session_set_table_style(
                state.sheet,
                tbl.r0,
                tbl.c0,
                e.target.value,
                flags,
              );
              refreshTablePanel();
              draw();
            } catch (err) {
              statusError(errText(err));
            }
          }}
        >
          {TABLE_STYLES.map(([label, value]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>
      <div className="space-y-1.5">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={Number(tbl.totals ?? 0) > 0}
            onChange={(e) => {
              try {
                wasm.session_table_totals(state.sheet, tbl.r0, tbl.c0, e.target.checked);
                refreshTablePanel();
                draw();
              } catch (err) {
                statusError(errText(err));
              }
            }}
          />
          <span>Total row</span>
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={Boolean(tbl.stripes ?? true)}
            onChange={(e) => {
              try {
                const flags =
                  (e.target.checked ? 1 : 0)
                  | (tbl.colStripes ? 2 : 0)
                  | (tbl.firstCol ? 4 : 0)
                  | (tbl.lastCol ? 8 : 0);
                wasm.session_set_table_style(
                  state.sheet,
                  tbl.r0,
                  tbl.c0,
                  String(tbl.style || "TableStyleMedium2"),
                  flags,
                );
                refreshTablePanel();
                draw();
              } catch (err) {
                statusError(errText(err));
              }
            }}
          />
          <span>Banded rows</span>
        </label>
      </div>
      <div className="pt-2">
        <Button size="sm" variant="secondary" onClick={() => convertTableToRange()}>
          Convert to range
        </Button>
      </div>
    </div>
  );
}

function PivotPanel() {
  const p = currentPivot();
  if (!p) {
    return (
      <p className="text-xs text-[var(--misty-theme-text-muted)]">
        Select a cell inside a PivotTable, or use Insert ▸ PivotTable.
      </p>
    );
  }

  return (
    <div className="space-y-3 text-xs">
      <div className="space-y-1">
        <label className={labelCls}>Name</label>
        <input
          type="text"
          defaultValue={p.name}
          key={p.name}
          className={fieldCls}
          onBlur={(e) => {
            const want = e.target.value.trim();
            if (!want || want === p.name) return;
            p.name = want;
            applyPivot(p);
          }}
          onKeyDown={(e) => e.stopPropagation()}
        />
        <div className="font-mono text-[11px] text-[var(--misty-theme-text-muted)]">
          {sheetNameAt(p.sourceSheet) ? sheetRef(sheetNameAt(p.sourceSheet)) : "?"}!
          {A1(p.source[0], p.source[1])}:{A1(p.source[2], p.source[3])}
        </div>
      </div>
      <div className="space-y-1">
        <div className={labelCls}>Fields (click to add)</div>
        <div className="flex flex-wrap gap-1">
          {p.fields.map((label, index) => {
            const where = pivotPlacement(p, index);
            return (
              <button
                key={index}
                type="button"
                className={`rounded border px-2 py-0.5 text-[11px] ${
                  where
                    ? "border-[var(--misty-theme-border)] bg-[var(--misty-theme-card)] text-[var(--misty-theme-text-muted)]"
                    : "border-[var(--misty-theme-border)] bg-[var(--misty-theme-bg)] text-[var(--misty-theme-text)] hover:bg-[var(--misty-theme-hover)]"
                }`}
                onClick={() => {
                  if (where) return;
                  const target = pivotFieldIsNumeric(p, index) ? "values" : "rows";
                  pivotAdd(p, index, target);
                }}
              >
                {label || `Column${index + 1}`}
              </button>
            );
          })}
        </div>
      </div>
      {PIVOT_AREAS.map(([key, title]) => (
        <div key={key} className="space-y-1">
          <div className={labelCls}>{title}</div>
          <div className="space-y-1 rounded border border-[var(--misty-theme-border)] bg-[var(--misty-theme-card)] p-1.5">
            {!p[key].length ? (
              <div className="text-[11px] text-[var(--misty-theme-text-muted)]">Empty</div>
            ) : (
              p[key].map((f, i) => (
                <div
                  key={`${key}-${f.field}-${i}`}
                  className="flex items-center justify-between gap-1 rounded bg-[var(--misty-theme-bg)] px-2 py-1"
                >
                  <span className="truncate">{p.fields[f.field] || `Column${f.field + 1}`}</span>
                  <div className="flex items-center gap-1">
                    {key === "values" ? (
                      <select
                        value={f.aggregate || "sum"}
                        className="h-5 rounded border border-[var(--misty-theme-border)] bg-[var(--misty-theme-card)] px-1 text-[10px]"
                        onChange={(e) => {
                          f.aggregate = e.target.value;
                          applyPivot(p);
                        }}
                      >
                        {PIVOT_AGGREGATES.map(([val, lbl]) => (
                          <option key={val} value={val}>{lbl}</option>
                        ))}
                      </select>
                    ) : null}
                    <button
                      type="button"
                      aria-label="Remove field"
                      className="rounded p-0.5 text-[var(--misty-theme-text-muted)] hover:bg-[var(--misty-theme-hover)]"
                      onClick={() => {
                        p[key].splice(i, 1);
                        applyPivot(p);
                      }}
                    >
                      <X className="h-3 w-3" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ))}
      <div className="space-y-1">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={Boolean(p.rowGrandTotals)}
            onChange={(e) => {
              p.rowGrandTotals = e.target.checked;
              applyPivot(p);
            }}
          />
          <span>Grand total row</span>
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={Boolean(p.colGrandTotals)}
            onChange={(e) => {
              p.colGrandTotals = e.target.checked;
              applyPivot(p);
            }}
          />
          <span>Grand total column</span>
        </label>
      </div>
      <div className="flex gap-2 pt-1">
        <Button
          size="sm"
          variant="primary"
          onClick={() => {
            if (!panelPivot) return;
            try {
              wasm.session_refresh_pivot(panelPivot.sheet, panelPivot.index);
              status.textContent = "pivot refreshed";
            } catch (e) {
              statusError(errText(e));
            }
            invalidateGrowth();
            draw();
            refreshPivotPanel();
          }}
        >
          Refresh
        </Button>
        <Button
          size="sm"
          variant="danger"
          onClick={async () => {
            if (!panelPivot) return;
            if (!(await confirmModal("Delete pivot table", `Delete "${p.name}"?`, "Delete"))) return;
            const pp = panelPivot;
            tryEdit(() => wasm.session_delete_pivot(pp.sheet, pp.index));
            refreshPivotPanel();
          }}
        >
          Delete
        </Button>
      </div>
    </div>
  );
}

function ChartPanel() {
  const c = currentChart();
  if (!c) {
    return (
      <p className="text-xs text-[var(--misty-theme-text-muted)]">
        Select a chart, or use Insert ▸ Chart.
      </p>
    );
  }

  return (
    <div className="space-y-3 text-xs">
      <div className="space-y-1">
        <label className={labelCls}>Chart type</label>
        <select
          value={c.kind}
          className={fieldCls}
          onChange={(e) => {
            c.kind = e.target.value;
            applyChart(c);
          }}
        >
          {CHART_KINDS.map(([val, lbl]) => (
            <option key={val} value={val}>{lbl}</option>
          ))}
        </select>
      </div>
      <div className="space-y-1">
        <label className={labelCls}>Title</label>
        <input
          type="text"
          defaultValue={c.title}
          key={`t-${c.title}`}
          className={fieldCls}
          onBlur={(e) => {
            c.title = e.target.value;
            applyChart(c);
          }}
          onKeyDown={(e) => e.stopPropagation()}
        />
      </div>
      <div className="space-y-1">
        <label className={labelCls}>Horizontal axis title</label>
        <input
          type="text"
          defaultValue={c.xTitle}
          key={`x-${c.xTitle}`}
          className={fieldCls}
          onBlur={(e) => {
            c.xTitle = e.target.value;
            applyChart(c);
          }}
          onKeyDown={(e) => e.stopPropagation()}
        />
      </div>
      <div className="space-y-1">
        <label className={labelCls}>Vertical axis title</label>
        <input
          type="text"
          defaultValue={c.yTitle}
          key={`y-${c.yTitle}`}
          className={fieldCls}
          onBlur={(e) => {
            c.yTitle = e.target.value;
            applyChart(c);
          }}
          onKeyDown={(e) => e.stopPropagation()}
        />
      </div>
      <div className="space-y-1">
        <label className={labelCls}>Legend</label>
        <select
          value={c.legend || ""}
          className={fieldCls}
          onChange={(e) => {
            c.legend = e.target.value || null;
            applyChart(c);
          }}
        >
          {LEGEND_POSITIONS.map(([val, lbl]) => (
            <option key={val} value={val}>{lbl}</option>
          ))}
        </select>
      </div>
      <div className="flex gap-2 pt-1">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            const r = effectiveRange();
            c.anchor = [r.r0, r.c0, Math.max(r.r1, r.r0 + 8), Math.max(r.c1, r.c0 + 4)];
            applyChart(c);
          }}
        >
          Move here
        </Button>
        <Button
          size="sm"
          variant="danger"
          onClick={async () => {
            if (!panelChart) return;
            if (!(await confirmModal("Delete chart", "Delete this chart?", "Delete"))) return;
            const pc = panelChart;
            tryEdit(() => wasm.session_delete_chart(pc.sheet, pc.index));
            refreshChartPanel();
          }}
        >
          Delete
        </Button>
      </div>
    </div>
  );
}

function PagePanel() {
  const [setup, setSetup] = useState<Record<string, unknown>>({});

  useEffect(() => {
    try {
      setSetup(JSON.parse(wasm.session_page_setup(state.sheet) || "{}") as Record<string, unknown>);
    } catch {
      setSetup({});
    }
  }, [state.sheet]);

  const update = (patch: Record<string, unknown>) => {
    const next = { ...setup, ...patch };
    setSetup(next);
    try {
      const entries = Object.entries(patch);
      wasm.session_set_page_setup(
        state.sheet,
        entries.map(([k]) => k),
        entries.map(([, v]) => String(v ?? "")),
      );
      draw();
    } catch (e) {
      statusError(errText(e));
    }
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="space-y-1">
        <label className={labelCls}>Orientation</label>
        <select
          value={String(setup.orientation || "portrait")}
          className={fieldCls}
          onChange={(e) => update({ orientation: e.target.value })}
        >
          <option value="portrait">Portrait</option>
          <option value="landscape">Landscape</option>
        </select>
      </div>
      <div className="space-y-1">
        <label className={labelCls}>Paper size</label>
        <select
          value={String(setup.paperSize || "letter")}
          className={fieldCls}
          onChange={(e) => update({ paperSize: e.target.value })}
        >
          <option value="letter">Letter</option>
          <option value="a4">A4</option>
          <option value="legal">Legal</option>
        </select>
      </div>
      <div className="space-y-1.5">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={Boolean(setup.gridlines)}
            onChange={(e) => update({ gridlines: e.target.checked })}
          />
          <span>Print gridlines</span>
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={Boolean(setup.headings)}
            onChange={(e) => update({ headings: e.target.checked })}
          />
          <span>Print row & column headings</span>
        </label>
      </div>
      <div className="flex gap-2 pt-1">
        <Button size="sm" variant="primary" onClick={() => printSheet()}>
          Print…
        </Button>
      </div>
    </div>
  );
}

function StatsPanel() {
  let s = effectiveRange();
  if (s.r0 === s.r1 && s.c0 === s.c1) {
    const b = usedBounds();
    s = { r0: 0, c0: s.c0, r1: Math.max(0, b.rows - 1), c1: s.c1 };
  }
  let d: {
    cols: number;
    cells: number;
    count: number;
    empty: number;
    unique: number;
    uniqueExact: boolean;
    numeric?: { count: number; sum: number; avg: number; median: number; min: number; max: number; stdev: number };
    frequency?: { value: string; count: number }[];
  } | null = null;
  try {
    d = JSON.parse(wasm.session_column_stats(state.sheet, s.r0, s.c0, s.r1, s.c1) || "null");
  } catch {
    d = null;
  }

  if (!d) return <p className="text-xs text-[var(--misty-theme-text-muted)]">No statistics available.</p>;

  const fmtN = (v: number | null | undefined) =>
    v == null ? "—" : String(Math.round(v * 1e6) / 1e6);

  return (
    <div className="space-y-3 text-xs">
      <div className="font-mono font-medium text-[var(--misty-theme-text)]">
        {d.cols === 1 ? `Column ${colName(s.c0)}` : A1range(s)}
      </div>
      <div className="space-y-1">
        <div className={labelCls}>Counts</div>
        <div className="flex justify-between"><span>Cells</span><span>{d.cells}</span></div>
        <div className="flex justify-between"><span>Non-empty</span><span>{d.count}</span></div>
        <div className="flex justify-between"><span>Empty</span><span>{d.empty}</span></div>
        <div className="flex justify-between"><span>Unique</span><span>{d.uniqueExact ? d.unique : `${d.unique}+`}</span></div>
      </div>
      {d.numeric && d.numeric.count > 0 ? (
        <div className="space-y-1 border-t border-[var(--misty-theme-border)] pt-2">
          <div className={labelCls}>Numbers</div>
          <div className="flex justify-between"><span>Sum</span><span>{fmtN(d.numeric.sum)}</span></div>
          <div className="flex justify-between"><span>Average</span><span>{fmtN(d.numeric.avg)}</span></div>
          <div className="flex justify-between"><span>Median</span><span>{fmtN(d.numeric.median)}</span></div>
          <div className="flex justify-between"><span>Min</span><span>{fmtN(d.numeric.min)}</span></div>
          <div className="flex justify-between"><span>Max</span><span>{fmtN(d.numeric.max)}</span></div>
          <div className="flex justify-between"><span>Std dev</span><span>{fmtN(d.numeric.stdev)}</span></div>
        </div>
      ) : null}
      {d.frequency?.length ? (
        <div className="space-y-1 border-t border-[var(--misty-theme-border)] pt-2">
          <div className={labelCls}>Most common</div>
          {d.frequency.slice(0, 8).map((e, i) => (
            <div key={i} className="flex justify-between gap-2">
              <span className="truncate">{e.value || "(blank)"}</span>
              <span className="font-mono text-[var(--misty-theme-text-muted)]">{e.count}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function HistoryPanel() {
  const [name, setName] = useState("");
  const [rev, setRev] = useState(0);

  let versions: { id: number; at: number; name?: string; kind: string; bytes: number }[] = [];
  let totalBytes = 0;
  try {
    versions = JSON.parse(wasm.session_versions() || "[]");
    totalBytes = wasm.session_versions_bytes();
  } catch {}
  void rev;

  const capture = () => {
    try {
      const r = JSON.parse(wasm.session_capture_version("named", name, Date.now())) as { stored: boolean };
      status.textContent = r.stored ? "version saved" : "no changes since the last version";
      setName("");
      setRev((x) => x + 1);
    } catch (e) {
      statusError(errText(e));
    }
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="flex gap-1.5">
        <input
          type="text"
          value={name}
          placeholder="Name this version (optional)"
          className={fieldCls}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter") capture();
          }}
        />
        <Button size="sm" variant="primary" onClick={capture}>Save</Button>
      </div>
      {!versions.length ? (
        <p className="text-[var(--misty-theme-text-muted)]">
          No saved versions yet. Save a version to keep a snapshot you can restore later.
        </p>
      ) : (
        <>
          <div className="text-[11px] text-[var(--misty-theme-text-muted)]">
            {versions.length} version{versions.length === 1 ? "" : "s"}, {fmtBytes(totalBytes)}
          </div>
          <div className="space-y-1.5">
            {versions.map((v) => {
              const label = v.name || (v.kind === "saved" ? "Saved" : v.kind === "named" ? "Named" : "Autosave");
              return (
                <div
                  key={v.id}
                  className="rounded border border-[var(--misty-theme-border)] bg-[var(--misty-theme-card)] p-2"
                >
                  <div className="font-medium text-[var(--misty-theme-text)]">{label}</div>
                  <div className="text-[11px] text-[var(--misty-theme-text-muted)]">
                    {new Date(v.at).toLocaleString()} · {fmtBytes(v.bytes)}
                  </div>
                  <div className="mt-1.5 flex gap-1.5">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={async () => {
                        let plan: { empty?: boolean; cellsChanged: number };
                        try {
                          plan = JSON.parse(wasm.session_plan_restore(v.id));
                        } catch (e) {
                          statusError(errText(e));
                          return;
                        }
                        if (plan.empty) {
                          status.textContent = "this version matches the document already";
                          return;
                        }
                        if (
                          !(await confirmModal(
                            `Restore "${label}"?`,
                            `${plan.cellsChanged} cell(s) will change. Undo brings your current work back.`,
                            "Restore",
                          ))
                        ) {
                          return;
                        }
                        try {
                          wasm.session_restore_version(v.id, Date.now());
                          draw();
                          renderTabs();
                          setRev((x) => x + 1);
                        } catch (e) {
                          statusError(errText(e));
                        }
                      }}
                    >
                      Restore
                    </Button>
                    <Button
                      size="sm"
                      variant="quiet"
                      onClick={() => {
                        wasm.session_hide_version(v.id);
                        setRev((x) => x + 1);
                      }}
                    >
                      Hide
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

function CommentsPanel() {
  const [draft, setDraft] = useState("");
  const [author, setAuthor] = useState(() => commentAuthor());
  const [rev, setRev] = useState(0);
  void rev;

  const row = state.sel.row;
  const col = state.sel.col;
  const thread = readThread(row, col);

  const post = () => {
    const text = draft.trim();
    if (!text) return;
    setCommentAuthor(author.trim());
    try {
      if (thread) wasm.session_reply_comment(state.sheet, row, col, text, author.trim(), commentStamp());
      else wasm.session_set_comment(state.sheet, row, col, text, author.trim(), commentStamp());
    } catch (e) {
      statusError(errText(e));
      return;
    }
    setDraft("");
    setRev((x) => x + 1);
    draw();
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="font-mono font-medium text-[var(--misty-theme-text)]">{A1(row, col)}</div>
      {thread ? (
        <div className="space-y-2">
          {thread.resolved ? (
            <div className="inline-block rounded bg-[var(--misty-theme-card)] px-1.5 py-0.5 text-[10px] font-medium">
              Resolved
            </div>
          ) : null}
          <div className="rounded border border-[var(--misty-theme-border)] bg-[var(--misty-theme-card)] p-2">
            <div className="flex items-center justify-between text-[11px] text-[var(--misty-theme-text-muted)]">
              <span className="font-medium text-[var(--misty-theme-text)]">{thread.author || "Anonymous"}</span>
              <span>{relativeTime(thread.created)}</span>
            </div>
            <div className="mt-1 whitespace-pre-wrap">{thread.text}</div>
          </div>
          {(thread.replies ?? []).map((rep, i) => (
            <div
              key={i}
              className="ml-3 rounded border border-[var(--misty-theme-border)] bg-[var(--misty-theme-card)] p-2"
            >
              <div className="flex items-center justify-between text-[11px] text-[var(--misty-theme-text-muted)]">
                <span className="font-medium text-[var(--misty-theme-text)]">{rep.author || "Anonymous"}</span>
                <span>{relativeTime(rep.created)}</span>
              </div>
              <div className="mt-1 whitespace-pre-wrap">{rep.text}</div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[var(--misty-theme-text-muted)]">No comment on this cell yet.</p>
      )}
      <textarea
        rows={3}
        value={draft}
        placeholder={thread ? "Reply…" : "Type a comment…"}
        className="w-full rounded border border-[var(--misty-theme-border)] bg-[var(--misty-theme-card)] p-2 text-xs text-[var(--misty-theme-text)]"
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => e.stopPropagation()}
      />
      <input
        type="text"
        value={author}
        placeholder="Your name (optional)"
        className={fieldCls}
        onChange={(e) => {
          setAuthor(e.target.value);
          setCommentAuthor(e.target.value.trim());
        }}
        onKeyDown={(e) => e.stopPropagation()}
      />
      <div className="flex flex-wrap gap-1.5">
        <Button size="sm" variant="primary" onClick={post}>
          {thread ? "Reply" : "Save"}
        </Button>
        {thread ? (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              try {
                wasm.session_resolve_comment(state.sheet, row, col, !thread.resolved);
                setRev((x) => x + 1);
                draw();
              } catch (e) {
                statusError(errText(e));
              }
            }}
          >
            {thread.resolved ? "Reopen" : "Resolve"}
          </Button>
        ) : null}
        {thread ? (
          <Button
            size="sm"
            variant="danger"
            onClick={() => {
              try {
                wasm.session_set_comment(state.sheet, row, col, "", "", "");
                setDraft("");
                setRev((x) => x + 1);
                draw();
              } catch (e) {
                statusError(errText(e));
              }
            }}
          >
            Delete
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export function SheetsSidePanel() {
  const activePanel = sheetsUiSlice.use((s) => s.activePanel);
  const panelTick = sheetsUiSlice.use((s) => s.panelTick);
  const title = chromeSlice.use((s) => s.sidePanelTitle);
  void panelTick;

  return (
    <OfficeSidePanel
      open={Boolean(activePanel)}
      title={title}
      onClose={() => closePanel()}
    >
      {activePanel === "dv" ? <DvPanel /> : null}
      {activePanel === "cf" ? <CfPanel /> : null}
      {activePanel === "table" ? <TablePanel /> : null}
      {activePanel === "pivot" ? <PivotPanel /> : null}
      {activePanel === "chart" ? <ChartPanel /> : null}
      {activePanel === "page" ? <PagePanel /> : null}
      {activePanel === "stats" ? <StatsPanel /> : null}
      {activePanel === "history" ? <HistoryPanel /> : null}
      {activePanel === "comments" ? <CommentsPanel /> : null}
    </OfficeSidePanel>
  );
}
