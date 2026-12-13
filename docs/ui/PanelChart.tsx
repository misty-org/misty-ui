// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { chartBandHooks, chartGallerySlice } from "../src/chart_surface";
import { useT } from "../src/localize";
import { useRibbonPanel } from "../src/ribbon_tabs_wiring";
import { useScope, useSlice } from "../src/scope";
import { RibbonButton } from "./kit/RibbonControl";

/** `editor.html` line 1351: the contextual Chart band, its style gallery from `chartGallerySlice`
 *  (`chart_surface.ts`). */
export function PanelChart() {
  const { t } = useT();
  const scope = useScope();
  const ribbonPanel = useRibbonPanel("chart");
  const hooks = chartBandHooks(scope);
  const role = useSlice(chartGallerySlice, (s) => s.role);
  const palettes = useSlice(chartGallerySlice, (s) => s.palettes);
  return (
    <div id="panelChart" className="ribbon-panel chart-ribbon" data-panel="chart" role="tabpanel" aria-labelledby="tabChart" {...ribbonPanel}>
      <div className="rgroup" data-group="chart-data">
        <div className="rgroup-ctl">
          <RibbonButton id="chartEditDataBtn" type="button" className="fmt fmt-big" title={t("panelChart.editData.title")} aria-label={t("panelChart.editData.label")} aria-haspopup="dialog" onClick={() => hooks.editData()}>
            <span className="ms" aria-hidden="true">
              table_chart
            </span>
            <span className="fmt-big-label">{t("panelChart.editDataShort")}</span>
          </RibbonButton>
        </div>{" "}
        <span className="rgroup-label">{t("panelChart.data")}</span>
      </div>{" "}
      <div className="rgroup" data-group="chart-layout">
        <div className="rgroup-ctl">
          <RibbonButton id="chartTypeBtn" type="button" className="fmt fmt-big" title={t("panelChart.changeType.title")} aria-label={t("panelChart.changeType.label")} aria-haspopup="menu" onClick={(e) => hooks.menu(e.currentTarget, "chart.type")}>
            <span className="ms" aria-hidden="true">
              bar_chart
            </span>
            <span className="fmt-big-label">{t("panelChart.type")}</span>
          </RibbonButton>{" "}
          <RibbonButton id="chartElementsBtn" type="button" className="fmt fmt-big" title={t("panelChart.elements.title")} aria-label={t("panelChart.elements.label")} aria-haspopup="menu" onClick={(e) => hooks.menu(e.currentTarget, "chart.elements")}>
            <span className="ms" aria-hidden="true">
              legend_toggle
            </span>
            <span className="fmt-big-label">{t("panelChart.elementsShort")}</span>
          </RibbonButton>
        </div>{" "}
        <span className="rgroup-label">{t("panelChart.layout")}</span>
      </div>{" "}
      <div className="rgroup" data-group="chart-styles">
        <div className="rgroup-ctl">
          <div id="chartStyleGallery" className="chart-ribbon-styles" role={role} aria-label={t("panelChart.styles.label")}>
            {palettes.map((palette) => {
              const label = t(palette.labelKey);
              return (
                <button
                  key={palette.palette}
                  type="button"
                  className="chart-palette chart-palette-ribbon"
                  data-command={`chart.style.${palette.palette}`}
                  role="radio"
                  aria-checked={palette.checked}
                  tabIndex={palette.tabIndex}
                  aria-label={label}
                  title={label}
                  disabled={palette.disabled}
                  onClick={() => hooks.style(palette.palette)}
                >
                  {palette.swatches.map((color, at) => (
                    <span key={at} className="chart-palette-dot" style={{ background: color }} />
                  ))}
                </button>
              );
            })}
          </div>
        </div>{" "}
        <span className="rgroup-label">{t("panelChart.styles")}</span>
      </div>{" "}
      <div className="rgroup" data-group="chart-settings">
        <div className="rgroup-ctl">
          <RibbonButton id="chartSettingsBtn" type="button" className="fmt fmt-big" title={t("panelChart.settings.title")} aria-label={t("panelChart.settings.label")} aria-haspopup="dialog" onClick={() => hooks.settings()}>
            <span className="ms" aria-hidden="true">
              tune
            </span>
            <span className="fmt-big-label">{t("panelChart.settingsShort")}</span>
          </RibbonButton>
        </div>{" "}
        <span className="rgroup-label">{t("panelChart.settingsGroup")}</span>
      </div>
    </div>
  );
}
