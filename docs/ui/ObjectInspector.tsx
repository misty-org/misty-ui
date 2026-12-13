// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import type { ChangeEvent } from "react";
import { useT } from "../src/localize";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { PropertiesTabStrip } from "./PropertiesTabStrip";
import {
  objectInspectorActions,
  objectInspectorSlice,
  setObjectInspectorValue,
  type ObjectInspectorActions,
  type ObjectInspectorField,
} from "../src/object_inspector";

/** One field's ref, value and `onChange`, under the name the module reads it by. */
function useField(field: ObjectInspectorField, fallback = "") {
  const scope = useScope();
  const ref = useElementRef<HTMLElement>(`objectInspector:${field}`);
  const value = useSlice(objectInspectorSlice, (state) => state.values[field]) ?? fallback;
  const onChange = (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setObjectInspectorValue(scope, field, event.currentTarget.value);
  return { ref, value, onChange };
}

/** Word's "Size and Position…" panel (`object_inspector.ts`), in the work area beside the page, from
 *  `objectInspectorSlice`. */
export function ObjectInspector() {
  const { t } = useT();
  const scope = useScope();
  const ref = useElementRef<HTMLElement>("objectInspector");
  const shown = useSlice(objectInspectorSlice, (state) => state.shown);
  const kind = useSlice(objectInspectorSlice, (state) => state.kind);
  const rotation = useSlice(objectInspectorSlice, (state) => state.rotation);
  const alt = useSlice(objectInspectorSlice, (state) => state.alt);
  const wrap = useSlice(objectInspectorSlice, (state) => state.wrap);
  const textbox = useSlice(objectInspectorSlice, (state) => state.textbox);
  const appearance = useSlice(objectInspectorSlice, (state) => state.appearance);
  const fill = useSlice(objectInspectorSlice, (state) => state.fill);
  const stroke = useSlice(objectInspectorSlice, (state) => state.stroke);
  const strokeLabel = useSlice(objectInspectorSlice, (state) => state.strokeLabel);
  const left = useField("left");
  const top = useField("top");
  const width = useField("width");
  const height = useField("height");
  const angle = useField("rotation");
  const wrapSelect = useField("wrap", "square");
  const insetLeft = useField("inset.left");
  const insetRight = useField("inset.right");
  const insetTop = useField("inset.top");
  const insetBottom = useField("inset.bottom");
  const anchor = useField("anchor", "top");
  const hOverflow = useField("hOverflow", "overflow");
  const vOverflow = useField("vOverflow", "overflow");
  const autofit = useField("autofit", "none");
  const altInput = useField("alt");
  const run = (action: keyof ObjectInspectorActions) => () => objectInspectorActions(scope)?.[action]();
  return (
    <aside ref={ref} className="object-inspector side-panel" hidden={!shown} aria-label={t("objectInspector.label")}>
      <header className="panel-head properties-panel-head">
        <div className="properties-panel-heading">
          <span>
            <strong className="panel-title">{t("objectInspector.label")}</strong>
            <small data-object-inspector-kind="">{kind}</small>
          </span>
        </div>
        <button type="button" className="panel-close" aria-label={t("objectInspector.close.label")} onClick={run("close")}>
          <span className="ms" aria-hidden="true">close</span>
        </button>
      </header>
      <PropertiesTabStrip owner="picture" />
      <div className="panel-body properties-panel-body">
        <p className="properties-panel-intro">{t("objectInspector.intro")}</p>
        <fieldset className="dialog-group property-section">
          <legend>{t("objectInspector.position")}</legend>
          <label className="dialog-field">
            {t("objectInspector.left")}
            <span className="number-control">
              <input data-object-prop="left" type="number" step="0.01" {...left} />
              <span>{t("objectInspector.inches")}</span>
            </span>
          </label>
          <label className="dialog-field">
            {t("objectInspector.top")}
            <span className="number-control">
              <input data-object-prop="top" type="number" step="0.01" {...top} />
              <span>{t("objectInspector.inches")}</span>
            </span>
          </label>
        </fieldset>
        <fieldset className="dialog-group property-section">
          <legend>{t("objectInspector.size")}</legend>
          <label className="dialog-field">
            {t("objectInspector.width")}
            <span className="number-control">
              <input data-object-prop="width" type="number" min="0.1" step="0.01" {...width} />
              <span>{t("objectInspector.inches")}</span>
            </span>
          </label>
          <label className="dialog-field">
            {t("objectInspector.height")}
            <span className="number-control">
              <input data-object-prop="height" type="number" min="0.1" step="0.01" {...height} />
              <span>{t("objectInspector.inches")}</span>
            </span>
          </label>
          <button type="button" className="dialog-button dialog-button-primary" data-object-inspector-apply="" onClick={run("applyGeometry")}>
            {t("objectInspector.applyGeometry")}
          </button>
        </fieldset>
        <fieldset className="dialog-group property-section" data-object-inspector-rotation="" hidden={!rotation}>
          <legend>{t("objectInspector.rotation")}</legend>
          <label className="dialog-field">
            {t("objectInspector.angle")}
            <span className="number-control">
              <input data-object-prop="rotation" type="number" min="0" max="360" step="1" {...angle} />
              <span>°</span>
            </span>
          </label>
          <button type="button" className="dialog-button" data-object-inspector-rotation-apply="" onClick={run("applyRotation")}>
            {t("objectInspector.applyRotation")}
          </button>
        </fieldset>
        <fieldset className="dialog-group property-section" data-object-inspector-wrap="" hidden={!wrap}>
          <legend>{t("objectInspector.wrapping")}</legend>
          <label className="dialog-field">
            {t("objectInspector.wrap")}
            <select data-object-inspector-wrap-select="" {...wrapSelect}>
              <option value="square">{t("objectInspector.wrap.square")}</option>
              <option value="tight">{t("objectInspector.wrap.tight")}</option>
              <option value="through">{t("objectInspector.wrap.through")}</option>
              <option value="topAndBottom">{t("objectInspector.wrap.topAndBottom")}</option>
              <option value="behind">{t("objectInspector.wrap.behind")}</option>
              <option value="front">{t("objectInspector.wrap.front")}</option>
            </select>
          </label>
          <button type="button" className="dialog-button" data-object-inspector-wrap-apply="" onClick={run("applyWrap")}>
            {t("objectInspector.applyWrap")}
          </button>
        </fieldset>
        <fieldset className="dialog-group property-section" data-object-inspector-textbox="" hidden={!textbox}>
          <legend>{t("objectInspector.textBoxBody")}</legend>
          <div className="property-grid-2">
            <label className="dialog-field">
              {t("objectInspector.leftInset")}
              <span className="number-control">
                <input data-object-textbox-inset="left" type="number" min="0" step="0.01" {...insetLeft} />
                <span>{t("objectInspector.inches")}</span>
              </span>
            </label>
            <label className="dialog-field">
              {t("objectInspector.rightInset")}
              <span className="number-control">
                <input data-object-textbox-inset="right" type="number" min="0" step="0.01" {...insetRight} />
                <span>{t("objectInspector.inches")}</span>
              </span>
            </label>
            <label className="dialog-field">
              {t("objectInspector.topInset")}
              <span className="number-control">
                <input data-object-textbox-inset="top" type="number" min="0" step="0.01" {...insetTop} />
                <span>{t("objectInspector.inches")}</span>
              </span>
            </label>
            <label className="dialog-field">
              {t("objectInspector.bottomInset")}
              <span className="number-control">
                <input data-object-textbox-inset="bottom" type="number" min="0" step="0.01" {...insetBottom} />
                <span>{t("objectInspector.inches")}</span>
              </span>
            </label>
          </div>
          <label className="dialog-field">
            {t("objectInspector.verticalAlignment")}
            <select data-object-textbox-anchor="" {...anchor}>
              <option value="top">{t("objectInspector.anchor.top")}</option>
              <option value="center">{t("objectInspector.anchor.center")}</option>
              <option value="bottom">{t("objectInspector.anchor.bottom")}</option>
            </select>
          </label>
          <label className="dialog-field">
            {t("objectInspector.horizontalOverflow")}
            <select data-object-textbox-h-overflow="" {...hOverflow}>
              <option value="overflow">{t("objectInspector.overflow.overflow")}</option>
              <option value="clip">{t("objectInspector.overflow.clip")}</option>
            </select>
          </label>
          <label className="dialog-field">
            {t("objectInspector.verticalOverflow")}
            <select data-object-textbox-v-overflow="" {...vOverflow}>
              <option value="overflow">{t("objectInspector.overflow.overflow")}</option>
              <option value="clip">{t("objectInspector.overflow.clip")}</option>
              <option value="ellipsis">{t("objectInspector.overflow.ellipsis")}</option>
            </select>
          </label>
          <label className="dialog-field">
            {t("objectInspector.autofit")}
            <select data-object-textbox-autofit="" {...autofit}>
              <option value="none">{t("objectInspector.autofit.none")}</option>
              <option value="shape">{t("objectInspector.autofit.shape")}</option>
              <option value="normal">{t("objectInspector.autofit.normal")}</option>
            </select>
          </label>
          <button type="button" className="dialog-button" data-object-inspector-textbox-apply="" onClick={run("applyTextBoxBody")}>
            {t("objectInspector.applyTextBoxBody")}
          </button>
        </fieldset>
        <fieldset className="dialog-group property-section" data-object-inspector-alt="" hidden={!alt}>
          <legend>{t("objectInspector.accessibility")}</legend>
          <label className="dialog-field">
            {t("objectInspector.description")}
            <input data-object-inspector-alt-input="" type="text" maxLength={255} placeholder={t("objectInspector.description.placeholder")} {...altInput} />
          </label>
          <button type="button" className="dialog-button" data-object-inspector-alt-apply="" onClick={run("applyDescription")}>
            {t("objectInspector.applyDescription")}
          </button>
        </fieldset>
        <fieldset className="dialog-group property-section" data-object-inspector-appearance="" hidden={!appearance}>
          <legend>{t("objectInspector.appearance")}</legend>
          <button type="button" className="dialog-button" data-object-inspector-fill="" hidden={!fill} onClick={run("openFill")}>
            {t("objectInspector.shapeFill")}
          </button>
          <button type="button" className="dialog-button" data-object-inspector-stroke="" hidden={!stroke} onClick={run("openOutline")}>
            {strokeLabel}
          </button>
        </fieldset>
      </div>
    </aside>
  );
}
