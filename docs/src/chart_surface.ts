// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// The chart's surfaces, assembled: the engine bridge, the Chart Data dialog,
// the Chart settings panel and the contextual Chart ribbon tab — and the one
// command tree they and the right-click menu and the palette share.
//
// Lifted out of `main.js` whole, because `main.js` is at its line ceiling and
// because this is one feature with one state: which chart, and what the engine
// says about it. Its whole contact with the application is `io`.
//
// The Chart tab follows ONLYOFFICE's (`common/main/lib/view/ChartTab.js`): it
// is contextual — disabled, with the reason, until a chart is selected; it
// carries Edit Data, the chart type, Chart Elements, the style gallery and the
// settings; and it sits after the Table tab at the right-hand end, where both
// references put contextual tabs.
//
// Cost: `sync` runs on repaint — one `chartData` read for the selected chart,
// and nothing when no chart is selected or open.
import { buildChartCommands, createChartBridge, PALETTE_KEYS } from "./chart_commands";
import type { ChartBridge } from "./chart_commands";
import { createChartDataDialog } from "./chart_data";
import { createChartPanel } from "./chart_panel";
import type { ChartCommandEntry } from "./chart_panel";
import type { ChartPanelTranslate, ChartPanelView } from "./chart_panel_format";
import { newestObject, placedObjectIds } from "./placed_objects";
import { insertChartTypeCommands } from "./chart_insert";
import { currentScope, defineLocal, defineSlice, elementOf } from "./scope";
import { ribbonTabsSlice } from "./ribbon_tabs_wiring";
import type { WasmDocument } from "../pkg/misty_docs_wasm";

type PlacedChart = NonNullable<ReturnType<typeof newestObject>>;

/** One swatch button of the Chart tab's style gallery, as it renders. */
export interface ChartPaletteView {
  palette: string;
  checked: boolean;
  tabIndex: number;
  labelKey: string;
  disabled: boolean;
  swatches: readonly string[];
}

/** The Chart tab's style gallery: one swatch button per palette, and the group's role. */
export const chartGallerySlice = defineSlice("chartGallery", () => ({
  role: "group" as "group" | "radiogroup",
  palettes: [] as readonly ChartPaletteView[],
}));

/** The Chart tab's buttons, for its component. */
export const chartBandHooks = defineLocal("chartBand", () => ({
  editData: (): void => {},
  settings: (): void => {},
  menu: (_button: HTMLElement, _commandId: string): void => {},
  style: (_palette: string): void => {},
}));

export interface ChartSurfaceSelection {
  node: string;
  kind: string;
  mode: string;
}

export interface ChartSurfaceIo {
  doc: () => WasmDocument | null | undefined;
  selection: () => ChartSurfaceSelection | null;
  apply: (result: unknown) => Promise<unknown>;
  blocked: () => boolean;
  blockedReason: () => string;
  setStatus: (text: string, kind?: string) => void;
  t: ChartPanelTranslate;
  registerModal: Parameters<typeof createChartDataDialog>[0]["registerModal"];
  returnFocus: () => void;
  showMenu: (button: HTMLElement, commands: readonly object[]) => void;
  reflectTab: (tab: HTMLElement, state: { enabled: boolean; reasonKey: string }) => void;
  selectTab: (name: string) => void;
}

/**
 * @param {object} io
 * @param {() => any} io.doc
 * @param {() => {node: string, kind: string, mode: string} | null} io.selection
 * @param {(result: unknown) => Promise<unknown>} io.apply
 * @param {() => boolean} io.blocked            refuses (and says why) when no edit may apply
 * @param {() => string} io.blockedReason       why no edit may apply, without saying it
 * @param {(text: string, kind?: string) => void} io.setStatus
 * @param {(key: string, params?: object) => string} io.t
 * @param {Function} io.registerModal
 * @param {() => void} io.returnFocus
 * @param {(button: HTMLElement, commands: object[]) => void} io.showMenu
 * @param {(tab: HTMLElement, state: {enabled: boolean, reasonKey: string}) => void} io.reflectTab
 * @param {(name: string) => void} io.selectTab
 */
export function createChartSurface(io: ChartSurfaceIo) {
  const bridge: ChartBridge = createChartBridge(io);
  const commandIo = {
    t: io.t,
    write: (node: Parameters<ChartBridge["write"]>[0], mutate: Parameters<ChartBridge["write"]>[1]) => bridge.write(node, mutate),
    openData: (node: string) => dialog.open(node),
    openSettings: (node: string, at?: string) => panel.open(node, at),
    blockedReason: () => io.blockedReason(),
  };
  const dialog = createChartDataDialog({
    bridge,
    t: io.t,
    registerModal: io.registerModal,
    fallbackFocus: io.returnFocus,
  });
  const panel = createChartPanel({
    bridge,
    commands: commandIo,
    selection: io.selection,
    t: io.t,
    returnFocus: io.returnFocus,
  });

  /** The selected chart's node, or null. */
  function selectedChart(): string | null {
    const selection = io.selection();
    return selection?.kind === "chart" && selection.mode === "selected" ? selection.node : null;
  }

  /** The command tree for the chart at `node` (default: the selected one), or
   *  an empty list when there is no chart there. */
  function commandsFor(node: string | null = selectedChart()): readonly ChartCommandEntry[] {
    const view = node ? bridge.view(node) : null;
    return view ? buildChartCommands(view, commandIo) : [];
  }

  // ---- the contextual Chart tab ----
  const scope = currentScope();
  const tab = () => elementOf<HTMLButtonElement>(scope, "ribbonTab:chart");
  const bandShown = () => ribbonTabsSlice.get(scope).selected === "chart";
  let galleryJson = "";

  const hooks = chartBandHooks(scope);
  hooks.menu = (button, commandId) => {
    const parent = commandsFor().find((command) => command.id === commandId);
    if (parent?.submenu) io.showMenu(button, parent.submenu);
  };
  hooks.editData = () => {
    const node = selectedChart();
    if (node) dialog.open(node);
  };
  hooks.settings = () => {
    const node = selectedChart();
    if (node) panel.open(node);
  };
  hooks.style = (palette) => {
    const node = selectedChart();
    const command = commandsFor(node)
      .find((entry) => entry.id === "chart.style")
      ?.submenu?.find((entry) => entry.id === `chart.style.${palette}`);
    if (command?.enabled !== false) command?.run?.();
  };
  // Opening the tab paints its gallery for the chart selected now.
  ribbonTabsSlice.of(scope).subscribe((next, previous) => {
    if (next.selected === "chart" && previous.selected !== "chart") queueMicrotask(() => sync());
  });

  /** The style gallery on the tab: one swatch button per palette, the colours
   *  the engine resolved from the document's theme. */
  function renderGallery(view: ChartPanelView | null) {
    const format = view?.format ?? {};
    const json = JSON.stringify([format.palettes, format.swatches, format.palette, view?.editable]);
    if (json === galleryJson) return;
    galleryJson = json;
    // A radio group only once it has radios: an empty `radiogroup` (no chart
    // selected yet) is announced with nothing in it. Until then it is a named
    // `group` — a role that may carry the name and may be empty.
    const role = (format.palettes ?? []).length ? "radiogroup" : "group";
    const palettes = (format.palettes ?? []).map((palette, index): ChartPaletteView => {
      const on = format.palette === palette;
      return {
        palette,
        checked: on,
        tabIndex: on || (!format.palette && index === 0) ? 0 : -1,
        labelKey: (PALETTE_KEYS as Readonly<Record<string, string | undefined>>)[palette] ?? "chart.palette.colorful",
        disabled: !view?.editable,
        swatches: format.swatches?.[index] ?? [],
      };
    });
    chartGallerySlice.set(scope, { role, palettes });
  }

  /** Keeps the tab, the panel and the dialog honest after any repaint. */
  function sync() {
    const node = selectedChart();
    const tabEl = tab();
    if (tabEl) {
      io.reflectTab(tabEl, { enabled: !!node, reasonKey: "chart.reason.noChartSelected" });
      if (tabEl.disabled && ribbonTabsSlice.get(scope).selected === "chart") io.selectTab("home");
    }
    if (node && bandShown()) renderGallery(bridge.view(node));
    panel.sync();
    dialog.sync();
  }

  /** Insert ▸ Chart: runs `insert`, finds the chart it created (the engine
   *  reports the caret, not the object), selects it with `select`, and opens
   *  its data — ONLYOFFICE's and Word's sequence. */
  async function insertAndOpen(insert: () => unknown, select: (chart: PlacedChart) => void) {
    const before = placedObjectIds(io.doc()!);
    const inserted = await insert();
    const chart = inserted ? newestObject(io.doc()!, before, "chart") : null;
    if (!chart) return false;
    select(chart);
    return dialog.open(chart.node);
  }

  /** Insert ▸ Chart's type picker, dropped from `button`: ONLYOFFICE's Insert
   *  Chart menu and Google Docs' Insert ▸ Chart submenu (`109` HF-258). Each
   *  row runs `insert(kind)`, which is the same insert-select-open-data path
   *  the palette's per-type rows take. */
  function openInsertMenu(button: HTMLElement | null, insert: (kind: string) => unknown) {
    if (!button) return;
    io.showMenu(button, insertChartTypeCommands(io.t, insert));
  }

  return {
    insertAndOpen,
    openInsertMenu,
    openData: (node: string | null = selectedChart()) => (node ? dialog.open(node) : false),
    openSettings: (node: string | null = selectedChart()) => (node ? panel.open(node) : false),
    commandsFor,
    sync,
    dialog,
    panel,
  };
}
