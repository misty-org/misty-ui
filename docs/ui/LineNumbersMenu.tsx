// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback, useRef } from "react";
import { useT } from "../src/localize";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { lineNumbersSlice, pageSetupHooks, pageSetupSlice, type LineNumberField } from "../src/page_setup";

const PRESETS = [
  { mode: "none", label: "lineNumbersMenu.none" },
  { mode: "continuous", label: "lineNumbersMenu.continuous" },
  { mode: "newPage", label: "lineNumbersMenu.restartEachPage" },
  { mode: "newSection", label: "lineNumbersMenu.restartEachSection" },
] as const;

/** A ref that hands the field to module code under `name` and commits it on the field's own `change` event (on
 *  blur, Enter or a spinner step), which React's `onChange` does not tell apart from typing. */
function useCommitOnChange(name: string, field: LineNumberField) {
  const scope = useScope();
  const elementRef = useElementRef<HTMLInputElement>(name);
  const mounted = useRef<{ element: HTMLInputElement; listener: () => void } | null>(null);
  return useCallback(
    (element: HTMLInputElement | null) => {
      elementRef(element);
      if (mounted.current) mounted.current.element.removeEventListener("change", mounted.current.listener);
      mounted.current = null;
      if (!element) return;
      const listener = () => pageSetupHooks(scope).lineNumberCommit(field);
      element.addEventListener("change", listener);
      mounted.current = { element, listener };
    },
    [scope, elementRef, field],
  );
}

/** `editor.html` line 2484: Layout ▸ Line numbers, from `lineNumbersSlice` (`page_setup.ts`). Its trigger is
 *  still the Layout band's, so the popover manager shows and hides it (`registerPopover`). */
export function LineNumbersMenu() {
  const { t } = useT();
  const scope = useScope();
  const hooks = pageSetupHooks(scope);
  const menuRef = useElementRef<HTMLDivElement>("lineNumbersMenu");
  const startRef = useCommitOnChange("lineNumberStart", "start");
  const countByRef = useCommitOnChange("lineNumberCountBy", "countBy");
  const distanceRef = useCommitOnChange("lineNumberDistance", "distance");
  const mode = useSlice(lineNumbersSlice, (s) => s.mode);
  const suppressed = useSlice(lineNumbersSlice, (s) => s.suppressed);
  const start = useSlice(lineNumbersSlice, (s) => s.start);
  const countBy = useSlice(lineNumbersSlice, (s) => s.countBy);
  const distance = useSlice(pageSetupSlice, (s) => s.distances.lineNumberDistance);
  return (
    <div ref={menuRef} id="lineNumbersMenu" className="context-menu spacing-menu" hidden role="menu" aria-label={t("ui.lineNumbers.label")}>
      <div className="menu-heading">{t("lineNumbersMenu.numbering")}</div>
      {PRESETS.map((preset) => (
        <button key={preset.mode} type="button" className="menu-item" data-linenumber={preset.mode} role="menuitemradio" aria-checked={mode === preset.mode} onClick={() => hooks.lineNumberPreset(preset.mode)}>
          <span className="menu-check" aria-hidden="true" />
          <span>{t(preset.label)}</span>
        </button>
      ))}
      <div className="menu-divider" />
      <label className="menu-row">
        <input id="lineNumberSuppress" type="checkbox" checked={suppressed} onChange={(e) => hooks.lineNumberSuppress(e.currentTarget.checked)} />
        <span>{t("lineNumbersMenu.skipThisParagraph")}</span>
      </label>
      <div className="menu-divider" />
      <div className="menu-heading">{t("lineNumbersMenu.options")}</div>
      <label className="menu-row">
        {t("lineNumbersMenu.startAt")}
        <input ref={startRef} id="lineNumberStart" type="number" min="0" max="32767" step="1" inputMode="numeric" aria-label={t("lineNumbersMenu.firstLineNumber.label")} value={start} onChange={(e) => lineNumbersSlice.set(scope, { start: e.currentTarget.value })} />
      </label>
      <label className="menu-row">
        {t("lineNumbersMenu.countBy")}
        <input ref={countByRef} id="lineNumberCountBy" type="number" min="1" max="32767" step="1" inputMode="numeric" aria-label={t("lineNumbersMenu.numberEveryNthLine.label")} value={countBy} onChange={(e) => lineNumbersSlice.set(scope, { countBy: e.currentTarget.value })} />
      </label>
      <label className="menu-row">
        {t("lineNumbersMenu.fromText")}
        <input ref={distanceRef} id="lineNumberDistance" type="number" data-measure-min-twip="0" data-measure-max-twip="31680" inputMode="decimal" aria-label={t("lineNumbersMenu.gapFromTextToNumbers.label")} value={distance} onChange={(e) => hooks.setDistance("lineNumberDistance", e.currentTarget.value)} />
        <span className="menu-unit" data-measure-suffix="">
          in
        </span>
      </label>
    </div>
  );
}
