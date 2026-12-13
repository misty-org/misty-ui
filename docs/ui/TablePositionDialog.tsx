// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import type { MouseEvent } from "react";
import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { tablePositionLocal, tablePositionSlice, type TablePositionForm } from "../src/table_position_dialog";

const H_ALIGN = [
  ["left", "tablePositionDialog.align.left"],
  ["center", "tablePositionDialog.align.center"],
  ["right", "tablePositionDialog.align.right"],
  ["inside", "tablePositionDialog.align.inside"],
  ["outside", "tablePositionDialog.align.outside"],
  ["offset", "tablePositionDialog.align.offset"],
] as const;

const V_ALIGN = [
  ["top", "tablePositionDialog.align.top"],
  ["center", "tablePositionDialog.align.center"],
  ["bottom", "tablePositionDialog.align.bottom"],
  ["inside", "tablePositionDialog.align.inside"],
  ["outside", "tablePositionDialog.align.outside"],
  ["offset", "tablePositionDialog.align.offset"],
] as const;

const H_RELATIVE = [
  ["column", "tablePositionDialog.relative.column"],
  ["margin", "tablePositionDialog.relative.margin"],
  ["page", "tablePositionDialog.relative.page"],
] as const;

const V_RELATIVE = [
  ["paragraph", "tablePositionDialog.relative.paragraph"],
  ["margin", "tablePositionDialog.relative.margin"],
  ["page", "tablePositionDialog.relative.page"],
] as const;

type TextField = "hOffset" | "vOffset" | "top" | "bottom" | "left" | "right";
type SelectField = "hAlign" | "hRelative" | "vAlign" | "vRelative";

function useField() {
  const scope = useScope();
  const form = useSlice(tablePositionSlice, (state) => state.form);
  const change = (name: keyof TablePositionForm, value: string | boolean) =>
    tablePositionLocal(scope).change({ ...form, [name]: value }, name);
  return { form, change };
}

function Measure({ id, name, label, min }: { id: string; name: TextField; label: string; min: string }) {
  const { t } = useT();
  const { form, change } = useField();
  const ref = useElementRef<HTMLInputElement>(`tablePosition:${name}`);
  const disabled = (name === "hOffset" && form.hAlign !== "offset") || (name === "vOffset" && form.vAlign !== "offset");
  return (
    <label className="dialog-field">
      {t(label)}
      <span className="number-control">
        <input ref={ref} id={id} type="number" min={min} max="22" step="0.01" inputMode="decimal" value={form[name]} disabled={disabled} onChange={(event) => change(name, event.currentTarget.value)} />
        <span>in</span>
      </span>
    </label>
  );
}

function Choice({ id, name, label, options }: { id: string; name: SelectField; label: string; options: readonly (readonly [string, string])[] }) {
  const { t } = useT();
  const { form, change } = useField();
  const ref = useElementRef<HTMLSelectElement>(`tablePosition:${name}`);
  return (
    <label className="dialog-field">
      {t(label)}
      <select ref={ref} id={id} className="dialog-select" value={form[name] ?? ""} onChange={(event) => change(name, event.currentTarget.value)}>
        {options.map(([value, key]) => (
          <option key={value} value={value}>
            {t(key)}
          </option>
        ))}
      </select>
    </label>
  );
}

function Check({ id, name, label }: { id: string; name: "moveWithText" | "allowOverlap"; label: string }) {
  const { t } = useT();
  const { form, change } = useField();
  const ref = useElementRef<HTMLInputElement>(`tablePosition:${name}`);
  return (
    <label className="dialog-check">
      <input ref={ref} id={id} type="checkbox" checked={form[name]} onChange={(event) => change(name, event.currentTarget.checked)} />
      <span>{t(label)}</span>
    </label>
  );
}

/** `editor.html` line 3258: Table ▸ Positioning, from `tablePositionSlice` (`table_position_dialog.ts`). */
export function TablePositionDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("tablePosition");
  const keep = (event: MouseEvent<HTMLButtonElement>) => event.preventDefault();
  const cancel = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    tablePositionLocal(scope).cancel();
  };
  return (
    <div id="tablePositionDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="tablePositionTitle" aria-describedby="tablePositionDescription" {...overlay}>
      <section className="dialog-card">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="tablePositionTitle">{t("tablePositionDialog.title")}</h2>
              <p id="tablePositionDescription">{t("tablePositionDialog.description")}</p>
            </div>
          </div>
          <button type="button" className="dialog-close" data-dialog-cancel="" title={t("watermarkDialog.close.title")} aria-label={t("tablePositionDialog.close.label")} onMouseDown={keep} onClick={cancel}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="dialog-body">
          <fieldset className="dialog-group">
            <legend>{t("tablePositionDialog.horizontal")}</legend>
            <div className="dialog-field-grid table-position-row">
              <Choice id="tablePositionHAlign" name="hAlign" label="tablePositionDialog.position" options={H_ALIGN} />
              <Measure id="tablePositionHOffset" name="hOffset" label="tablePositionDialog.offset" min="-22" />
              <Choice id="tablePositionHRelative" name="hRelative" label="tablePositionDialog.relativeTo" options={H_RELATIVE} />
            </div>
          </fieldset>
          <fieldset className="dialog-group">
            <legend>{t("tablePositionDialog.vertical")}</legend>
            <div className="dialog-field-grid table-position-row">
              <Choice id="tablePositionVAlign" name="vAlign" label="tablePositionDialog.position" options={V_ALIGN} />
              <Measure id="tablePositionVOffset" name="vOffset" label="tablePositionDialog.offset" min="-22" />
              <Choice id="tablePositionVRelative" name="vRelative" label="tablePositionDialog.relativeTo" options={V_RELATIVE} />
            </div>
          </fieldset>
          <fieldset className="dialog-group">
            <legend>{t("tablePositionDialog.distance")}</legend>
            <div className="dialog-field-grid table-position-distances">
              <Measure id="tablePositionTop" name="top" label="tablePositionDialog.top" min="0" />
              <Measure id="tablePositionBottom" name="bottom" label="tablePositionDialog.bottom" min="0" />
              <Measure id="tablePositionLeft" name="left" label="tablePositionDialog.left" min="0" />
              <Measure id="tablePositionRight" name="right" label="tablePositionDialog.right" min="0" />
            </div>
          </fieldset>
          <div className="dialog-field-grid">
            <Check id="tablePositionMoveWithText" name="moveWithText" label="tablePositionDialog.moveWithText" />
            <Check id="tablePositionOverlap" name="allowOverlap" label="tablePositionDialog.allowOverlap" />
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
                tablePositionLocal(scope).apply();
              }}
            >
              {t("tablePositionDialog.apply")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
