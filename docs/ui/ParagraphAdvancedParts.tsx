// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback, type MouseEvent as ReactMouseEvent } from "react";
import { paragraphAdvancedHooks, paragraphAdvancedSlice, type MixedCheck } from "../src/paragraph_advanced";
import { useT } from "../src/localize";
import { useElementRef, useScope, type DocsScope, useSlice } from "../src/scope";

const BORDER_STYLE_OPTIONS = [
  ["single", "paragraphAdvanced.bordersingle"],
  ["double", "paragraphAdvanced.borderdouble"],
  ["dotted", "paragraphAdvanced.borderdotted"],
  ["dashed", "paragraphAdvanced.borderdashed"],
  ["dotDash", "paragraphAdvanced.borderdotDash"],
  ["dotDotDash", "paragraphAdvanced.borderdotDotDash"],
] as const;

const OUTLINE_LEVELS = [
  ["0", "paragraphAdvanced.outline0"],
  ["1", "paragraphAdvanced.outline1"],
  ["2", "paragraphAdvanced.outline2"],
  ["3", "paragraphAdvanced.outline3"],
  ["4", "paragraphAdvanced.outline4"],
  ["5", "paragraphAdvanced.outline5"],
  ["6", "paragraphAdvanced.outline6"],
  ["7", "paragraphAdvanced.outline7"],
  ["8", "paragraphAdvanced.outline8"],
  ["9", "paragraphAdvanced.outline9"],
] as const;

/** A border button's press (`paragraph_advanced.ts`): it keeps the document's selection and applies `edge`'s
 *  border with the options' style, width and distance. For the inspector's `.border-btn` buttons. */
export function borderPress(scope: DocsScope, edge: string) {
  return {
    onMouseDown: (e: ReactMouseEvent) => e.preventDefault(),
    onClick: (e: ReactMouseEvent) => {
      e.preventDefault();
      paragraphAdvancedHooks(scope).border(edge);
    },
  };
}

/** A checkbox that can say "mixed": `indeterminate` is a property with no attribute, so it is set on the element. */
function MixedCheckbox({ id, value, onToggle }: { id: string; value: MixedCheck; onToggle: (on: boolean) => void }) {
  const ref = useCallback(
    (element: HTMLInputElement | null) => {
      if (element) element.indeterminate = value.indeterminate;
    },
    [value.indeterminate],
  );
  return <input ref={ref} id={id} type="checkbox" checked={value.checked} onChange={(e) => onToggle(e.currentTarget.checked)} />;
}

/** The Paragraph properties panel's border options (`editor.html`'s `#borderColor` to the between-paragraphs
 *  notice), from `paragraphAdvancedSlice`. */
export function ParagraphBorderOptions() {
  const { t } = useT();
  const scope = useScope();
  const state = useSlice(paragraphAdvancedSlice, (s) => s);
  const set = (patch: Partial<typeof state>) => paragraphAdvancedSlice.set(scope, patch);
  return (
    <>
      <label className="border-color" title={t("paragraphPropertiesPanel.borderColor.title")}>
        <input id="borderColor" type="color" value={state.borderColor} aria-label={t("paragraphPropertiesPanel.borderColor.label")} onChange={(e) => set({ borderColor: e.currentTarget.value })} />
      </label>{" "}
      <label className="dialog-field">
        <span>{t("paragraphAdvanced.borderStyle")}</span>
        <select ref={useElementRef<HTMLSelectElement>("paraBorderStyle")} id="paraBorderStyle" className="dialog-select" value={state.borderStyle} onChange={(e) => set({ borderStyle: e.currentTarget.value })}>
          {BORDER_STYLE_OPTIONS.map(([style, key]) => (
            <option key={style} value={style}>
              {t(key)}
            </option>
          ))}
          <option value="imported" disabled>
            {t("paragraphAdvanced.importedStyle")}
          </option>
        </select>
      </label>{" "}
      <p id="paraBorderImportedNote" hidden={!state.imported} className="dialog-note">
        {t("paragraphAdvanced.importedNote")}
      </p>{" "}
      <label className="dialog-field">
        <span>{t("paragraphAdvanced.borderWidth")}</span>
        <input ref={useElementRef<HTMLInputElement>("paraBorderWidth")} id="paraBorderWidth" type="number" min="0.25" max="12" step="0.125" value={state.borderWidth} onChange={(e) => set({ borderWidth: e.currentTarget.value })} />
      </label>{" "}
      <label className="dialog-field">
        <span>{t("paragraphAdvanced.borderPadding")}</span>
        <input ref={useElementRef<HTMLInputElement>("paraBorderPadding")} id="paraBorderPadding" type="number" min="0" max="31" step="1" value={state.borderPadding} onChange={(e) => set({ borderPadding: e.currentTarget.value })} />
      </label>
      <button type="button" className="chip-btn" aria-pressed={state.betweenPressed} id="paraBorderBetween" {...borderPress(scope, "between")}>
        {t("paragraphAdvanced.between")}
      </button>
      <p className="dialog-note">{t("paragraphAdvanced.betweenNotice")}</p>
    </>
  );
}

/** The Paragraph properties panel's "Direction and pagination" group, from `paragraphAdvancedSlice`. */
export function ParagraphDirectionSection() {
  const { t } = useT();
  const scope = useScope();
  const hooks = paragraphAdvancedHooks(scope);
  const state = useSlice(paragraphAdvancedSlice, (s) => s);
  const disabled = state.hasRange === false;
  const title = state.hasRange === null ? undefined : state.hasRange ? "" : t("paragraphAdvanced.selectText");
  const press = (rtl: boolean) => ({
    onMouseDown: (e: ReactMouseEvent) => e.preventDefault(),
    onClick: (e: ReactMouseEvent) => {
      e.preventDefault();
      hooks.runDirection(rtl);
    },
  });
  return (
    <fieldset className="dialog-group property-section">
      <legend>{t("paragraphAdvanced.title")}</legend>{" "}
      <span id="runDirectionReason" hidden>
        {t("paragraphAdvanced.selectText")}
      </span>{" "}
      <button id="runDirectionRtl" data-command="format.direction.rtl" aria-pressed={state.runPressed.rtl as "true" | "false" | "mixed"} type="button" className="chip-btn" disabled={disabled} title={title} {...press(true)}>
        {t("paragraphAdvanced.runRtl")}
      </button>{" "}
      <button id="runDirectionLtr" data-command="format.direction.ltr" aria-pressed={state.runPressed.ltr as "true" | "false" | "mixed"} type="button" className="chip-btn" disabled={disabled} title={title} {...press(false)}>
        {t("paragraphAdvanced.runLtr")}
      </button>{" "}
      <label className="dialog-field">
        <span>{t("paragraphAdvanced.direction")}</span>
        <select ref={useElementRef<HTMLSelectElement>("paraDirection")} id="paraDirection" className="dialog-select" value={state.direction} onChange={(e) => hooks.direction(e.currentTarget.value)}>
          <option value="" disabled>
            {t("paragraphAdvanced.mixed")}
          </option>
          <option value="false">{t("paragraphAdvanced.directionfalse")}</option>
          <option value="true">{t("paragraphAdvanced.directiontrue")}</option>
        </select>
      </label>{" "}
      <label className="dialog-check">
        <MixedCheckbox id="paraWidow" value={state.widow} onToggle={(on) => hooks.widow(on)} />
        <span>{t("paragraphAdvanced.paraWidow")}</span>
      </label>{" "}
      <label className="dialog-check">
        <MixedCheckbox id="paraContextual" value={state.contextual} onToggle={(on) => hooks.contextual(on)} />
        <span>{t("paragraphAdvanced.paraContextual")}</span>
      </label>{" "}
      <label className="dialog-field">
        <span>{t("paragraphAdvanced.outline")}</span>
        <select ref={useElementRef<HTMLSelectElement>("paraOutline")} id="paraOutline" className="dialog-select" value={state.outline} onChange={(e) => hooks.outline(e.currentTarget.value)}>
          <option value="" disabled>
            {t("paragraphAdvanced.mixed")}
          </option>
          {OUTLINE_LEVELS.map(([level, key]) => (
            <option key={level} value={level}>
              {t(key)}
            </option>
          ))}
        </select>
      </label>
    </fieldset>
  );
}

/** "Clear all paragraph formatting", at the foot of the Paragraph properties panel. */
export function ParagraphClearAll() {
  const { t } = useT();
  const scope = useScope();
  return (
    <button
      id="paraClearAll"
      type="button"
      className="dialog-button dialog-button-utility property-clear"
      onMouseDown={(e) => e.preventDefault()}
      onClick={(e) => {
        e.preventDefault();
        paragraphAdvancedHooks(scope).clearAll();
      }}
    >
      {t("paragraphAdvanced.clear")}
    </button>
  );
}
