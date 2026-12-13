// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { contentControlsLocal, controlPropsSlice } from "../src/content_controls";
import { DATE_FORMATS } from "../src/content_control_model";
import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";

function ItemRow({ itemKey, display, value }: { itemKey: number; display: string; value: string }) {
  const { t } = useT();
  const scope = useScope();
  const displayRef = useElementRef<HTMLInputElement>(`controlItemDisplay:${itemKey}`);
  const set = (patch: { display?: string; value?: string }) =>
    controlPropsSlice.set(scope, (state) => ({ items: state.items.map((row) => (row.key === itemKey ? { ...row, ...patch } : row)) }));
  return (
    <li className="control-item-row">
      <input ref={displayRef} type="text" maxLength={255} value={display} className="control-item-display" aria-label={t("controls.props.itemDisplay")} onChange={(e) => set({ display: e.currentTarget.value })} />
      <input type="text" maxLength={255} value={value} className="control-item-value" aria-label={t("controls.props.itemValue")} onChange={(e) => set({ value: e.currentTarget.value })} />
      <button type="button" className="dialog-button control-item-remove" aria-label={t("controls.props.removeItem")} onClick={() => contentControlsLocal(scope).handlers?.removeItem(itemKey)}>
        {t("controls.props.removeItem")}
      </button>
    </li>
  );
}

/** `editor.html` line 1739: Content control properties, from `controlPropsSlice` (`content_controls.ts`). */
export function ControlPropsDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("controlProps");
  const titleRef = useElementRef<HTMLInputElement>("controlPropsTitle");
  const addItemRef = useElementRef<HTMLButtonElement>("controlPropsAddItem");
  const s = useSlice(controlPropsSlice, (state) => state);
  const set = (patch: Partial<ReturnType<typeof controlPropsSlice.get>>) => controlPropsSlice.set(scope, patch);
  const handlers = () => contentControlsLocal(scope).handlers;
  return (
    <div id="controlPropsDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="controlPropsHeading" aria-describedby="controlPropsKind" {...overlay}>
      <section className="dialog-card control-props-dialog">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="controlPropsHeading">{t("controls.props.title")}</h2>
              {" "}
              <p id="controlPropsKind">{s.kind}</p>
            </div>
          </div>
          {" "}
          <button id="controlPropsClose" type="button" className="dialog-close" title={t("watermarkDialog.close.title")} aria-label={t("controls.props.close")} onClick={() => handlers()?.closeProperties()}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        {" "}
        <div className="dialog-body control-props-body">
          <div className="dialog-field-grid">
            <label className="dialog-field">
              {t("controls.props.titleField")}
              <input ref={titleRef} id="controlPropsTitle" type="text" maxLength={255} value={s.title} onChange={(e) => set({ title: e.currentTarget.value })} />
            </label>
            {" "}
            <label className="dialog-field">
              {t("controls.props.tag")}
              <input id="controlPropsTag" type="text" maxLength={255} value={s.tag} onChange={(e) => set({ tag: e.currentTarget.value })} />
            </label>
          </div>
          {" "}
          <div className="dialog-field-grid">
            <label className="dialog-check">
              <input id="controlPropsUseColor" type="checkbox" checked={s.useColor} onChange={(e) => set({ useColor: e.currentTarget.checked })} />
              <span>{t("controls.props.useColor")}</span>
            </label>
            {" "}
            <input id="controlPropsColor" type="color" value={s.color} disabled={!s.useColor} aria-label={t("controls.props.color")} onChange={(e) => set({ color: e.currentTarget.value })} />
            {" "}
            <label className="dialog-field">
              {t("controls.props.role")}
              <select id="controlPropsRole" className="dialog-select" value={s.role} onChange={(e) => set({ role: e.currentTarget.value })}>
                <option value="">{t("formRoles.anyone")}</option>
                {s.roles.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {" "}
          <label id="controlPropsPlaceholderRow" className="dialog-field" hidden={s.placeholderHidden}>
            {t("controls.props.placeholder")}
            <input id="controlPropsPlaceholder" type="text" maxLength={255} value={s.placeholder} disabled={!s.placeholderEnabled} onChange={(e) => set({ placeholder: e.currentTarget.value })} />
          </label>
          {" "}
          <label className="dialog-check">
            <input id="controlPropsTemporary" type="checkbox" checked={s.temporary} onChange={(e) => set({ temporary: e.currentTarget.checked })} />
            <span>{t("controls.props.temporary")}</span>
          </label>
          {" "}
          <fieldset className="dialog-group">
            <legend>{t("controls.props.locking")}</legend>
            {" "}
            <label className="dialog-check">
              <input id="controlPropsLockControl" type="checkbox" checked={s.lockControl} onChange={(e) => set({ lockControl: e.currentTarget.checked })} />
              <span>{t("controls.props.lockControl")}</span>
            </label>
            {" "}
            <label className="dialog-check">
              <input id="controlPropsLockContent" type="checkbox" checked={s.lockContent} onChange={(e) => set({ lockContent: e.currentTarget.checked })} />
              <span>{t("controls.props.lockContent")}</span>
            </label>
          </fieldset>
          {" "}
          <fieldset id="controlPropsListRow" className="dialog-group" hidden={s.listHidden}>
            <legend>{t("controls.props.list")}</legend>
            {" "}
            <ul id="controlPropsList" className="control-item-list">
              {s.items.map((item) => (
                <ItemRow key={item.key} itemKey={item.key} display={item.display} value={item.value} />
              ))}
            </ul>
            {" "}
            <button ref={addItemRef} id="controlPropsAddItem" type="button" className="dialog-button" onClick={() => handlers()?.addItem()}>
              {t("controls.props.addItem")}
            </button>
          </fieldset>
          {" "}
          <fieldset id="controlPropsDateRow" className="dialog-group" hidden={s.dateHidden}>
            <legend>{t("controls.props.dateFormat")}</legend>
            {" "}
            <input id="controlPropsDateFormat" type="text" maxLength={255} list="controlPropsDateFormats" aria-label={t("controls.props.dateFormat")} value={s.dateFormat} onChange={(e) => handlers()?.setDateFormat(e.currentTarget.value)} />
            {" "}
            <datalist id="controlPropsDateFormats">
              {DATE_FORMATS.map((format) => (
                <option key={format} value={format} />
              ))}
            </datalist>
            {" "}
            <small id="controlPropsDatePreview" className="settings-note">
              {s.datePreview}
            </small>
          </fieldset>
        </div>
        {" "}
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button id="controlPropsCancel" type="button" className="dialog-button" onClick={() => handlers()?.closeProperties()}>
              {t("watermarkDialog.cancel")}
            </button>
            {" "}
            <button id="controlPropsOk" type="button" className="dialog-button dialog-button-primary" onClick={() => handlers()?.applyProperties()}>
              {t("controls.props.apply")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
