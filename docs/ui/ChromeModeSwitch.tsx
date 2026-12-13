// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useRef, type KeyboardEvent, type MouseEvent } from "react";
import { chromeModeHooks, chromeModeSlice } from "../src/editor_chrome_modes";
import { useT } from "../src/localize";
import { radioIndex } from "../src/radio_group";
import { useScope, useSlice } from "../src/scope";

const MODES = ["compact", "ribbon"] as const;

function ChromeModeOption({ id, value, label, checked, buttons, onPick }: { id: string; value: string; label: string; checked: boolean; buttons: Map<string, HTMLButtonElement>; onPick: (value: string) => void }) {
  const onClick = (event: MouseEvent<HTMLButtonElement>) => {
    // Matching `onButton`: a segmented control must not take the caret's
    // selection away from the document the way a plain button press would.
    event.preventDefault();
    onPick(value);
  };
  return (
    <button
      ref={(element) => {
        if (element) buttons.set(value, element);
        else buttons.delete(value);
      }}
      type="button"
      id={id}
      className="chrome-mode-btn"
      role="radio"
      data-chrome-mode={value}
      aria-checked={checked}
      tabIndex={checked ? 0 : -1}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

/** The toolbar mode switch in the bar (`editor.html`'s `.chrome-mode`), a radio group rendered from
 *  `chromeModeSlice`; a pick calls `setChromeMode` through `chromeModeHooks` (`editor_chrome_modes.ts`). */
export function ChromeModeSwitch() {
  const { t } = useT();
  const scope = useScope();
  const mode = useSlice(chromeModeSlice, (s) => s.mode);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const select = (value: string, focus = false) => {
    const setChromeMode = chromeModeHooks(scope).setChromeMode;
    if (!setChromeMode) return;
    chromeModeSlice.set(scope, { mode: value as typeof mode });
    if (focus) buttons.current.get(value)?.focus();
    setChromeMode(value);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const at = MODES.findIndex((value) => buttons.current.get(value) === event.target);
    const next = radioIndex(event.key, at, MODES.length);
    if (next === null) return;
    // In a radio group the arrows both move focus and change the selection, so
    // arrowing to an option chooses it — no second keypress, which is what
    // makes the group operable at all.
    event.preventDefault();
    select(MODES[next], true);
  };
  return (
    <div className="chrome-mode" role="radiogroup" aria-label={t("ui.toolbarMode.label")} onKeyDown={onKeyDown}>
      <ChromeModeOption id="modeCompact" value="compact" label={t("ui.compact")} checked={mode === "compact"} buttons={buttons.current} onPick={select} />
      <ChromeModeOption id="modeRibbon" value="ribbon" label={t("ui.ribbon")} checked={mode === "ribbon"} buttons={buttons.current} onPick={select} />
    </div>
  );
}
