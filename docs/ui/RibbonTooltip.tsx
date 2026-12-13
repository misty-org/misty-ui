// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { ribbonTooltipSlice } from "../src/ribbon_tooltip";
import { useElementRef, useSlice } from "../src/scope";

/** The ribbon's one delayed tooltip (`ribbon_tooltip.ts`, which upstream appended to the body at install), from
 *  `ribbonTooltipSlice`; the module places it under the control it names. */
export function RibbonTooltip() {
  const state = useSlice(ribbonTooltipSlice, (s) => s);
  return (
    <div ref={useElementRef("ribbonTooltip")} className={state.visible ? "ribbon-tooltip is-visible" : "ribbon-tooltip"} role="tooltip" hidden={!state.shown}>
      {state.name}
      {state.shortcut ? <kbd>{state.shortcut}</kbd> : null}
      {state.detail ? <span className="ribbon-tooltip-detail">{state.detail}</span> : null}
    </div>
  );
}
