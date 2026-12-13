// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { LINE_PRESETS, spacingHooks, spacingSlice, type SpacingSide } from "../src/spacing_menu";
import { useT } from "../src/localize";
import { usePopoverMenu } from "../src/popover_manager";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { useNativeChange } from "./kit/useNativeChange";

// An attribute rather than a class: the stylesheet and a guard both read it, and
// there is nothing to keep in sync.
const fromStyle = (inherited: boolean) => (inherited ? "true" : undefined);

/** `editor.html` line 2447: Home ▸ Line & paragraph spacing, from `spacingSlice` (`spacing_menu.ts`). */
export function SpacingMenu() {
  const { t } = useT();
  const scope = useScope();
  const menu = usePopoverMenu("lineSpacing");
  const state = useSlice(spacingSlice, (s) => s);
  const hooks = spacingHooks(scope);
  const modeRef = useElementRef<HTMLSelectElement>("lineSpacingMode");
  const valueRef = useNativeChange<HTMLInputElement>(() => hooks.applyCustom(), useElementRef<HTMLInputElement>("lineSpacingValue"));
  const beforeRef = useNativeChange<HTMLInputElement>(() => hooks.applyTypedSpace("before"), useElementRef<HTMLInputElement>("spaceBefore"));
  const afterRef = useNativeChange<HTMLInputElement>(() => hooks.applyTypedSpace("after"), useElementRef<HTMLInputElement>("spaceAfter"));
  const press = (run: () => void) => ({
    onMouseDown: (e: { preventDefault(): void }) => e.preventDefault(),
    onClick: (e: { preventDefault(): void }) => {
      e.preventDefault();
      run();
    },
  });
  const typed = (which: SpacingSide, value: string) =>
    spacingSlice.set(scope, (s) => (which === "before" ? { before: { ...s.before, value } } : { after: { ...s.after, value } }));
  return (
    <div id="spacingMenu" className="context-menu spacing-menu" role="menu" aria-label={t("ui.lineParagraphSpacing.label")} {...menu}>
      <div className="menu-heading">{t("spacingMenu.lineSpacing")}</div>{" "}
      {LINE_PRESETS.map((preset) => (
        <button
          key={preset.percent}
          type="button"
          className="menu-item spacing-line"
          data-percent={String(preset.percent)}
          role="menuitemradio"
          aria-checked={state.checked === null ? undefined : state.checked === preset.percent}
          data-from-style={fromStyle(state.checked === preset.percent && state.checkedFromStyle)}
          {...press(() => hooks.applyLinePercent(preset.percent))}
        >
          <span className="menu-check" aria-hidden="true" />
          {preset.label}
        </button>
      ))}{" "}
      <div className="menu-divider" />{" "}
      <div className="menu-heading">{t("spacingMenu.lineSpacingOptions")}</div>{" "}
      <label className="menu-row">
        {t("spacingMenu.mode")}
        <select
          ref={modeRef}
          id="lineSpacingMode"
          className="menu-select"
          aria-label={t("spacingMenu.lineSpacingMode.label")}
          value={state.mode}
          onChange={(e) => {
            spacingSlice.set(scope, { mode: e.currentTarget.value });
            hooks.reflectUnit();
          }}
        >
          <option value="multiple">{t("lineSpacingMode.multiple")}</option>
          <option value="atLeast">{t("lineSpacingMode.atLeast")}</option>
          <option value="exact">{t("lineSpacingMode.exactly")}</option>
        </select>
      </label>{" "}
      <label className="menu-row">
        {t("spacingMenu.value")}
        <input
          ref={valueRef}
          id="lineSpacingValue"
          type="number"
          min="0"
          step={state.step}
          inputMode="decimal"
          aria-label={t("spacingMenu.lineSpacingValue.label")}
          value={state.value}
          title={state.valueTitle || undefined}
          data-from-style={fromStyle(state.valueFromStyle)}
          onChange={(e) => spacingSlice.set(scope, { value: e.currentTarget.value })}
        />
        <span className="menu-unit" id="lineSpacingUnit">
          {state.unit}
        </span>
      </label>{" "}
      <p id="lineSpacingFromStyle" className="menu-note" hidden={!state.note}>
        {state.note}
      </p>{" "}
      <div className="menu-divider" />{" "}
      <button type="button" className="menu-item" id="spaceBeforeToggle" role="menuitem" data-space-state={state.beforeToggle.state ?? undefined} {...press(() => hooks.toggleSpace("before"))}>
        <span className="menu-item-icon" aria-hidden="true" />
        <span className="menu-item-label">{state.beforeToggle.labelKey ? t(state.beforeToggle.labelKey) : null}</span>
      </button>{" "}
      <button type="button" className="menu-item" id="spaceAfterToggle" role="menuitem" data-space-state={state.afterToggle.state ?? undefined} {...press(() => hooks.toggleSpace("after"))}>
        <span className="menu-item-icon" aria-hidden="true" />
        <span className="menu-item-label">{state.afterToggle.labelKey ? t(state.afterToggle.labelKey) : null}</span>
      </button>{" "}
      <div className="menu-divider" />{" "}
      <label className="menu-row">
        {t("spacingMenu.spaceBefore")}
        <input
          ref={beforeRef}
          id="spaceBefore"
          type="number"
          min="0"
          max="720"
          step="1"
          inputMode="numeric"
          value={state.before.value}
          title={state.before.title || undefined}
          data-from-style={fromStyle(state.before.fromStyle)}
          onChange={(e) => typed("before", e.currentTarget.value)}
        />
        <span className="menu-unit">pt</span>
      </label>{" "}
      <label className="menu-row">
        {t("spacingMenu.spaceAfter")}
        <input
          ref={afterRef}
          id="spaceAfter"
          type="number"
          min="0"
          max="720"
          step="1"
          inputMode="numeric"
          value={state.after.value}
          title={state.after.title || undefined}
          data-from-style={fromStyle(state.after.fromStyle)}
          onChange={(e) => typed("after", e.currentTarget.value)}
        />
        <span className="menu-unit">pt</span>
      </label>
    </div>
  );
}
