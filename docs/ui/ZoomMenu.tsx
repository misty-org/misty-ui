// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useElementRef, useSlice } from "../src/scope";
import { zoomMenuSlice } from "../src/view_zoom";

const PRESETS = [
  { zoom: "0.5", label: "50%" },
  { zoom: "0.75", label: "75%" },
  { zoom: "0.9", label: "90%" },
  { zoom: "1", label: "100%" },
  { zoom: "1.25", label: "125%" },
  { zoom: "1.5", label: "150%" },
  { zoom: "2", label: "200%" },
] as const;

const FITS = [
  { mode: "fit-width", label: "zoomMenu.fitWidth" },
  { mode: "fit-page", label: "zoomMenu.fitPage" },
] as const;

/** `editor.html` line 2831: the status bar's zoom menu, its rows ticked from `zoomMenuSlice` (`view_zoom.ts`). Its
 *  popover and presses are `editor_zoom.ts`'s, through `elementOf(scope, "zoomMenu")`. */
export function ZoomMenu() {
  const { t } = useT();
  const mode = useSlice(zoomMenuSlice, (s) => s.mode);
  const factor = useSlice(zoomMenuSlice, (s) => s.factor);
  const reflected = mode !== "";
  return (
    <div ref={useElementRef("zoomMenu")} id="zoomMenu" className="context-menu zoom-menu" hidden role="menu" aria-label={t("ui.zoomPresets.label")}>
      {PRESETS.map((preset) => (
        <button
          key={preset.zoom}
          type="button"
          className="menu-item zoom-preset"
          data-zoom={preset.zoom}
          role="menuitemradio"
          aria-checked={reflected ? mode === "custom" && Math.abs(Number(preset.zoom) - factor) < 1e-6 : undefined}
        >
          <span className="menu-check" aria-hidden="true" />
          <span className="menu-item-label">{preset.label}</span>
        </button>
      ))}
      <div className="menu-divider" />
      {FITS.map((fit) => (
        <button key={fit.mode} type="button" className="menu-item zoom-fit" data-zoom-mode={fit.mode} role="menuitemradio" aria-checked={reflected ? mode === fit.mode : undefined}>
          <span className="menu-check" aria-hidden="true" />
          <span className="menu-item-label">{t(fit.label)}</span>
        </button>
      ))}
    </div>
  );
}
