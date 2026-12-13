// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback, type MouseEvent } from "react";
import { useControl } from "../src/control_state";
import { listAdvancedHooks, type ListAdvancedAction } from "../src/list_advanced";
import { useT } from "../src/localize";
import { useScope } from "../src/scope";

/** A control of the section: its state from `controlSlice` (what `list_advanced.ts` reflects through
 *  `reflectControl`), and the element handed to that module under its id, for the values it reads and the
 *  validity it reports. A field's text stays its own, as a ribbon field's does. */
function useListControl<T extends HTMLElement>(id: string) {
  const scope = useScope();
  const { ref: controlRef, state } = useControl<T>(id);
  const ref = useCallback(
    (element: T | null) => {
      controlRef(element);
      if (element) scope.elements.set(id, element);
      else scope.elements.delete(id);
    },
    [scope, id, controlRef],
  );
  return { ref, state };
}

function ApplyButton({ id, action, label }: { id: string; action: ListAdvancedAction; label: string }) {
  const scope = useScope();
  const { ref, state } = useListControl<HTMLButtonElement>(id);
  // The press keeps the document's selection, as `onButton` does.
  const onMouseDown = (event: MouseEvent<HTMLButtonElement>) => event.preventDefault();
  const onClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    listAdvancedHooks(scope).press?.(action);
  };
  return (
    <button ref={ref} id={id} type="button" className="chip-btn" disabled={state.disabled} onMouseDown={onMouseDown} onClick={onClick}>
      {label}
    </button>
  );
}

/** The Paragraph properties panel's List settings (`editor.html`'s `listAdvanced*`), driven by `list_advanced.ts`:
 *  its enablement and the caret's definition come from `reflectControl`, its buttons through `listAdvancedHooks`. */
export function ListAdvancedSection() {
  const { t } = useT();
  const reason = useListControl<HTMLParagraphElement>("listAdvancedReason");
  const scheme = useListControl<HTMLSelectElement>("listAdvancedScheme");
  const start = useListControl<HTMLInputElement>("listAdvancedStart");
  const aligned = useListControl<HTMLInputElement>("listAdvancedAligned");
  const indent = useListControl<HTMLInputElement>("listAdvancedIndent");
  const suffix = useListControl<HTMLSelectElement>("listAdvancedSuffix");
  const symbol = useListControl<HTMLInputElement>("listAdvancedSymbol");
  const picture = useListControl<HTMLInputElement>("listAdvancedPicture");
  const pictureWidth = useListControl<HTMLInputElement>("listAdvancedPictureWidth");
  const pictureHeight = useListControl<HTMLInputElement>("listAdvancedPictureHeight");
  return (
    <fieldset className="dialog-group property-section">
      <legend>{t("listAdvanced.title")}</legend>
      {" "}
      <p ref={reason.ref} id="listAdvancedReason" className="dialog-note" hidden={reason.state.hidden}>
        {t("listAdvanced.reason")}
      </p>
      {" "}
      <label className="dialog-field">
        <span>{t("listAdvanced.scheme")}</span>
        <select ref={scheme.ref} id="listAdvancedScheme" className="dialog-select" disabled={scheme.state.disabled}>
          <option value="decimal">1. / 1.1. / 1.1.1.</option>
          <option value="outline">1. / a. / i.</option>
          <option value="bullet">• / ○ / ▪</option>
        </select>
      </label>
      <ApplyButton id="listAdvancedSchemeApply" action="scheme" label={t("listAdvanced.applyScheme")} />
      {" "}
      <label className="dialog-field">
        <span>{t("listAdvanced.start")}</span>
        <input ref={start.ref} id="listAdvancedStart" type="number" min="1" max="32767" step="1" defaultValue="1" disabled={start.state.disabled} />
      </label>
      {" "}
      <label className="dialog-field">
        <span>{t("listAdvanced.aligned")}</span>
        <input ref={aligned.ref} id="listAdvancedAligned" type="number" min="-22" max="22" step="0.05" defaultValue="0" disabled={aligned.state.disabled} />
      </label>
      {" "}
      <label className="dialog-field">
        <span>{t("listAdvanced.indent")}</span>
        <input ref={indent.ref} id="listAdvancedIndent" type="number" min="-22" max="22" step="0.05" defaultValue="0.5" disabled={indent.state.disabled} />
      </label>
      {" "}
      <label className="dialog-field">
        <span>{t("listAdvanced.suffix")}</span>
        <select ref={suffix.ref} id="listAdvancedSuffix" className="dialog-select" disabled={suffix.state.disabled}>
          <option value="tab">{t("listAdvanced.tab")}</option>
          <option value="space">{t("listAdvanced.space")}</option>
          <option value="nothing">{t("listAdvanced.nothing")}</option>
        </select>
      </label>
      {" "}
      <ApplyButton id="listAdvancedApply" action="settings" label={t("listAdvanced.apply")} />
      {" "}
      <label className="dialog-field">
        <span>{t("listAdvanced.symbol")}</span>
        <input ref={symbol.ref} id="listAdvancedSymbol" type="text" defaultValue={"•"} />
      </label>
      <ApplyButton id="listAdvancedSymbolApply" action="symbol" label={t("listAdvanced.applySymbol")} />
      {" "}
      <label className="dialog-field">
        <span>{t("listAdvanced.picture")}</span>
        <input ref={picture.ref} id="listAdvancedPicture" type="file" accept="image/png,image/jpeg,image/webp,image/gif" />
      </label>
      {" "}
      <label className="dialog-field">
        <span>{t("listAdvanced.pictureWidth")}</span>
        <input ref={pictureWidth.ref} id="listAdvancedPictureWidth" type="number" min="0.05" max="22" step="0.05" defaultValue="0.15" />
      </label>
      {" "}
      <label className="dialog-field">
        <span>{t("listAdvanced.pictureHeight")}</span>
        <input ref={pictureHeight.ref} id="listAdvancedPictureHeight" type="number" min="0.05" max="22" step="0.05" defaultValue="0.15" />
      </label>
      {" "}
      <ApplyButton id="listAdvancedPictureApply" action="picture" label={t("listAdvanced.applyPicture")} />
    </fieldset>
  );
}
