// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { Fragment, type KeyboardEvent } from "react";
import { chartPanelHandlers, chartPanelSlice, type ChartPanelCheck, type ChartPanelModel } from "../src/chart_panel";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { ChartFormatSections } from "./ChartFormatSections";

const STEPS: Readonly<Record<string, number | undefined>> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

function Check({ check, off, onToggle }: { check: ChartPanelCheck; off: string; onToggle: () => void }) {
  return (
    <label className="chart-panel-check" title={off || undefined}>
      <input type="checkbox" defaultChecked={check.checked} disabled={!!off} onChange={onToggle} />
      {check.label}
    </label>
  );
}

function Sections({ model }: { model: ChartPanelModel }) {
  const scope = useScope();
  const data = useElementRef<HTMLFieldSetElement>("chartPanelData");
  const handlers = chartPanelHandlers(scope);
  const run = (id: string) => handlers.run(id);
  const onSwatchKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    const all = [...event.currentTarget.querySelectorAll<HTMLElement>(".chart-palette")];
    const at = all.indexOf(document.activeElement as HTMLElement);
    all[(at + step + all.length) % all.length]?.focus();
  };
  return (
    <>
      {model.notice ? <p className={`chart-data-reason${model.notice.refusal ? " is-refusal" : ""}`}>{model.notice.text}</p> : null}
      <fieldset className="dialog-group property-section chart-panel-section">
        <legend>{model.typeHeading}</legend>
        <label className="dialog-field">
          {model.typeLabel}
          <select defaultValue={model.kind} disabled={!model.editable} data-chart-control="type" onChange={(e) => run(`chart.type.${e.currentTarget.value}`)}>
            {model.typeGroups.map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.options.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      </fieldset>
      <fieldset className="dialog-group property-section chart-panel-section">
        <legend>{model.styleHeading}</legend>
        <div className="chart-palette-grid" role="radiogroup" aria-label={model.styleHeading} onKeyDown={onSwatchKey}>
          {model.palettes.map((palette) => (
            <button
              key={palette.palette}
              type="button"
              className="chart-palette"
              data-palette={palette.palette}
              role="radio"
              aria-checked={palette.checked}
              tabIndex={palette.tabIndex}
              aria-label={palette.label}
              title={palette.label}
              disabled={!model.editable}
              onClick={() => run(`chart.style.${palette.palette}`)}
            >
              {palette.colors.map((color, index) => (
                <span key={index} className="chart-palette-dot" style={{ background: color }} />
              ))}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="dialog-group property-section chart-panel-section">
        <legend>{model.elementsHeading}</legend>
        <label className="dialog-field">
          {model.titleLabel}
          <select defaultValue={model.titleState} disabled={!model.editable} data-chart-control="title" onChange={(e) => run(`chart.title.${e.currentTarget.value}`)}>
            {model.titleOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>
        {model.titleText ? (
          <label className="dialog-field">
            {model.titleText.label}
            <input
              type="text"
              defaultValue={model.titleText.value}
              maxLength={model.titleText.maxLength}
              disabled={!model.editable}
              data-chart-control="titleText"
              aria-label={model.titleText.label}
              onBlur={(e) => {
                if (e.currentTarget.value !== e.currentTarget.defaultValue) handlers.writeTitle(e.currentTarget.value);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
            />
          </label>
        ) : null}
        <label className="dialog-field">
          {model.legendLabel}
          <select defaultValue={model.legend} disabled={!model.editable} data-chart-control="legend" onChange={(e) => run(`chart.legend.${e.currentTarget.value}`)}>
            {model.legendOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>
        {model.legendOverlay ? <Check check={model.legendOverlay} off={model.off} onToggle={() => run(model.legendOverlay!.command)} /> : null}
        <label className="dialog-field">
          {model.labelsLabel}
          <select defaultValue={model.labelValue} disabled={!model.editable} data-chart-control="labels" onChange={(e) => run(`chart.labels.${e.currentTarget.value}`)}>
            {model.labelOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>
        {model.axisChecks ? (
          <div className="chart-panel-checks">
            {model.axisChecks.map((check) => (
              <Check key={check.command} check={check} off={model.off} onToggle={() => run(check.command)} />
            ))}
          </div>
        ) : null}
      </fieldset>
      <ChartFormatSections sections={model.formatSections} />
      <fieldset ref={data} className="dialog-group property-section chart-panel-section">
        <legend>{model.dataHeading}</legend>
        <p className="chart-panel-summary">{model.dataSummary}</p>
        <button type="button" className="dialog-button" data-chart-control="editData" onClick={() => run("chart.editData")}>
          {model.editData}
        </button>
      </fieldset>
    </>
  );
}

/** The Chart settings panel (`chart_panel.ts`), from `chartPanelSlice`. Upstream built it in script and appended it
 *  to `.workarea` on first open; the Axes, Series and Text sections come from `chart_panel_format.ts`. */
export function ChartPanel() {
  const scope = useScope();
  const panel = useElementRef<HTMLElement>("chartPanel");
  const open = useSlice(chartPanelSlice, (state) => state.open);
  const revision = useSlice(chartPanelSlice, (state) => state.revision);
  const shell = useSlice(chartPanelSlice, (state) => state.shell);
  const model = useSlice(chartPanelSlice, (state) => state.model);
  const note = useSlice(chartPanelSlice, (state) => state.note);
  const noteError = useSlice(chartPanelSlice, (state) => state.noteError);
  if (!shell) return null;
  return (
    <aside
      ref={panel}
      id="chartPanel"
      className="side-panel properties-panel chart-panel"
      hidden={!open}
      aria-labelledby="chartPanelTitle"
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.defaultPrevented) {
          event.preventDefault();
          chartPanelHandlers(scope).close();
        }
      }}
    >
      <header className="panel-head properties-panel-head">
        <div className="properties-panel-heading">
          <span>
            <strong className="panel-title" id="chartPanelTitle">{shell.title}</strong>
            <small>{shell.intro}</small>
          </span>
        </div>
        <button type="button" className="panel-close" aria-label={shell.close} title={shell.close} onClick={() => chartPanelHandlers(scope).close()}>
          <span className="ms" aria-hidden="true">close</span>
        </button>
      </header>
      <div className="panel-body properties-panel-body chart-panel-body">
        {model ? <Fragment key={revision}><Sections model={model} /></Fragment> : null}
        <p className={`chart-data-note${noteError ? " error" : ""}`} role="status" aria-live="polite">
          {note}
        </p>
      </div>
    </aside>
  );
}
