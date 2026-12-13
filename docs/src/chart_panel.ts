// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// The Chart settings panel — ONLYOFFICE's right-hand chart panel and Word's
// Format Chart pane, for the selected chart.
//
// ONLYOFFICE's document editor shows a chart's settings in its right panel
// (`documenteditor/main/app/template/ChartSettings.template`: size, wrap, type
// and style, data, advanced settings) and keeps axis bounds and label
// positions in Advanced Settings. Word puts the same in the Format pane. This
// panel is one place for all of it, grouped the way a reader looks for it:
// Type, Style, Elements, Axes, Data — and nothing a reader cannot use: a
// family with no axes shows no axis controls, a family that cannot place its
// labels offers no positions.
//
// Every control here runs the SAME command object the Chart tab, the
// right-click menu and the palette run (`chart_commands.mjs`), looked up by
// id. The axis bounds are the one exception — they are typed values, not
// choices — and go through the same bridge.
//
// Cost: a render is one `chartData` read and O(controls) DOM work; `sync` on
// repaint is one read and a string compare while the panel is open.
import { buildChartCommands, CHART_TYPE_KEYS, groupedTypes, LEGEND_KEYS, LABEL_POSITION_KEYS, PALETTE_KEYS, titleState } from "./chart_commands";
import type { ChartBridge } from "./chart_commands";
import { axisFormatFields, renderSeriesSection, renderTextSection } from "./chart_panel_format";
import type {
  ChartFormatChange,
  ChartFormatSection,
  ChartInputControl,
  ChartPanelAxis,
  ChartPanelFormat,
  ChartPanelKit,
  ChartPanelTranslate,
} from "./chart_panel_format";
import { commit, currentScope, defineLocal, defineSlice, elementOf } from "./scope";

type KeyMap = Readonly<Record<string, string | undefined>>;

export interface ChartCommandEntry {
  id?: string;
  submenu?: readonly ChartCommandEntry[];
  enabled?: boolean;
  disabledReason?: string;
  run?: () => unknown;
}

export interface ChartPanelSelection {
  node: string;
  kind: string;
}

export interface ChartPanelIo {
  bridge: ChartBridge;
  commands: Parameters<typeof buildChartCommands>[1];
  selection: () => ChartPanelSelection | null;
  t: ChartPanelTranslate;
  returnFocus?: () => void;
}

export interface ChartPanel {
  open: (target?: string | null, at?: string) => boolean;
  close: () => void;
  sync: () => void;
  isOpen: () => boolean;
  node: () => string | null | undefined;
  render: () => void;
}

/** One row of a select the panel renders: an option, or a group of options. */
export interface ChartPanelOption {
  value: string;
  label: string;
}

export interface ChartPanelOptionGroup {
  label: string;
  options: ChartPanelOption[];
}

export interface ChartPanelPalette {
  palette: string;
  label: string;
  checked: boolean;
  tabIndex: number;
  colors: string[];
}

export interface ChartPanelCheck {
  label: string;
  checked: boolean;
  command: string;
}

/** What one render of the panel shows, every word already in the reader's language. */
export interface ChartPanelModel {
  editable: boolean;
  /** Why a disabled check is disabled ("" when editable). */
  off: string;
  notice: { text: string; refusal: boolean } | null;
  typeHeading: string;
  typeLabel: string;
  typeGroups: ChartPanelOptionGroup[];
  kind: string;
  styleHeading: string;
  palettes: ChartPanelPalette[];
  elementsHeading: string;
  titleLabel: string;
  titleOptions: ChartPanelOption[];
  titleState: string;
  titleText: { value: string; maxLength: number; label: string } | null;
  legendLabel: string;
  legendOptions: ChartPanelOption[];
  legend: string;
  legendOverlay: ChartPanelCheck | null;
  labelsLabel: string;
  labelOptions: ChartPanelOption[];
  labelValue: string;
  axisChecks: ChartPanelCheck[] | null;
  dataHeading: string;
  dataSummary: string;
  editData: string;
  /** The Axes, Series and Text sections (`chart_panel_format.ts`), placed before Data. */
  formatSections: ChartFormatSection[];
}

/** The Chart settings panel as it renders: `open` is its visibility, `revision` moves with every render (the
 *  panel's sections are rebuilt each time, as upstream's were), and `note` is the status line under them. */
export const chartPanelSlice = defineSlice("chartPanel", () => ({
  open: false,
  revision: 0,
  shell: null as { title: string; intro: string; close: string } | null,
  model: null as ChartPanelModel | null,
  note: "",
  noteError: false,
}));

/** The panel's handlers, for the controls it renders. */
export const chartPanelHandlers = defineLocal("chartPanel", () => ({
  run: (_id: string) => {},
  writeTitle: (_text: string) => {},
  close: () => {},
}));

/** Every leaf of a command tree, by id. O(commands). */
function commandIndex(tree: readonly ChartCommandEntry[]): Map<string, ChartCommandEntry> {
  const index = new Map<string, ChartCommandEntry>();
  const walk = (entries: readonly ChartCommandEntry[]) => {
    for (const entry of entries) {
      if (entry.submenu) walk(entry.submenu);
      else if (entry.id) index.set(entry.id, entry);
    }
  };
  walk(tree);
  return index;
}

/**
 * @param {object} io
 * @param {ReturnType<import("./chart_commands").createChartBridge>} io.bridge
 * @param {object} io.commands   the `io` `buildChartCommands` takes
 * @param {() => {node: string, kind: string} | null} io.selection
 * @param {(key: string, params?: object) => string} io.t
 * @param {() => void} [io.returnFocus]
 */
export function createChartPanel(io: ChartPanelIo): ChartPanel {
  const t = io.t;
  const scope = currentScope();
  const panelEl = () => elementOf(scope, "chartPanel");
  let node: string | null | undefined = null;
  let lastJson = "";
  let commands = new Map<string, ChartCommandEntry>();
  // What the Series and Text sections have picked, kept across re-renders so
  // a change does not throw the reader back to the first series.
  const seriesState = { index: 0 };
  const textState = { target: "chart" };
  let kit: ChartPanelKit | null = null;
  const isOpen = () => chartPanelSlice.get(scope).open;

  const run = (id: string) => {
    const command = commands.get(id);
    if (command && command.enabled !== false) command.run?.();
  };

  function axisFields(heading: string, role: string, axis: ChartPanelAxis, editable: boolean, format: ChartPanelFormat): ChartFormatSection | null {
    if (!axis?.present) return null;
    const items = axisFormatFields(kit!, role, axis, format);
    if (axis.numeric) {
      const bound = (which: "minimum" | "maximum", value: string | undefined): ChartInputControl => ({
        kind: "input",
        type: "text",
        inputMode: "decimal",
        value: value as string,
        placeholder: t("chart.axis.auto"),
        axis: `${role}.${which}`,
        disabled: !editable,
        onChange: (text) => {
          const change = { [which]: text.trim() };
          void io.bridge.write(node, (patch) => ({ ...patch, format: { [`${role}Axis`]: change } }), {
            onRefused: (sentence) => note(sentence, true),
          }).then(render);
        },
      });
      items.push({
        kind: "grid2",
        fields: [
          { kind: "field", label: t("chart.axis.minimum"), control: bound("minimum", axis.minimum) },
          { kind: "field", label: t("chart.axis.maximum"), control: bound("maximum", axis.maximum) },
        ],
      });
    }
    items.push({
      kind: "check",
      label: t("chart.axis.reverse"),
      checked: !!axis.reverse,
      disabledReason: editable ? "" : t("chart.readOnly"),
      onChange: (on) => {
        void io.bridge.write(node, (patch) => ({ ...patch, format: { [`${role}Axis`]: { reverse: on } } })).then(render);
      },
    });
    return { key: `axis:${role}`, heading, items };
  }

  function note(message: string, isError = false) {
    chartPanelSlice.set(scope, { note: message || "", noteError: !!isError && !!message });
  }

  function render() {
    if (!isOpen() || !node) return;
    const view = io.bridge.view(node);
    if (!view) {
      close();
      return;
    }
    lastJson = view.json;
    const tree: readonly ChartCommandEntry[] = buildChartCommands(view, io.commands);
    commands = commandIndex(tree);
    const format = view.format ?? {};
    const editable = commands.get("chart.legend.none")?.enabled !== false;
    const reason = commands.get("chart.legend.none")?.disabledReason ?? "";
    kit = {
      t,
      editable,
      reason,
      titleLimit: view.titleLimit || 1024,
      render,
      writeFormat: (change: ChartFormatChange) =>
        void io.bridge
          .write(node, (patch) => ({ ...patch, format: change }), { onRefused: (sentence) => note(sentence, true) })
          .then(render),
    };

    const notice = !editable ? reason : view.replacesWorkbook ? t("chart.replacesWorkbook") : "";

    // ---- Style: palettes as swatches, ONLYOFFICE's style gallery ----
    const palettes: ChartPanelPalette[] = (format.palettes ?? []).map((palette, index) => {
      const on = format.palette === palette;
      return {
        palette,
        label: t((PALETTE_KEYS as KeyMap)[palette] ?? "chart.palette.colorful"),
        checked: on,
        tabIndex: on || (!format.palette && index === 0) ? 0 : -1,
        colors: format.swatches?.[index] ?? [],
      };
    });

    // ---- Elements: ONLYOFFICE's Chart Elements, as fields ----
    const positions = format.labelPositions ?? [];
    const labelOptions: ChartPanelOption[] = [{ value: "none", label: t("chart.labels.none") }];
    if (positions.length === 0) labelOptions.push({ value: "show", label: t("chart.labels.show") });
    for (const position of positions) {
      labelOptions.push({ value: position, label: t((LABEL_POSITION_KEYS as KeyMap)[position] ?? "chart.labels.show") });
    }
    const labelValue = !format.dataLabels
      ? "none"
      : positions.length === 0
        ? "show"
        : format.labelPosition || positions[0];
    const vertical: ChartPanelAxis = format.verticalAxis ?? {};
    const horizontal: ChartPanelAxis = format.horizontalAxis ?? {};
    const off = editable ? "" : reason;

    const model: ChartPanelModel = {
      editable,
      off,
      notice: notice ? { text: notice, refusal: !editable } : null,
      // ---- Type ----
      typeHeading: t("chart.typeHeading"),
      typeLabel: t("chart.typeLabel"),
      typeGroups: groupedTypes(view.kinds ?? []).map((group) => ({
        label: t(group.key),
        options: group.kinds.map((kind) => ({ value: kind, label: t((CHART_TYPE_KEYS as KeyMap)[kind] ?? "chart.kind.column") })),
      })),
      kind: view.kind,
      styleHeading: t("chart.style"),
      palettes,
      elementsHeading: t("chart.elements"),
      titleLabel: t("chart.element.title"),
      titleOptions: [
        { value: "none", label: t("chart.titleState.none") },
        { value: "above", label: t("chart.titleState.above") },
        { value: "overlay", label: t("chart.titleState.overlay") },
      ],
      titleState: titleState(view),
      titleText: view.title ? { value: view.title, maxLength: view.titleLimit || 1024, label: t("chart.titleField") } : null,
      legendLabel: t("chart.element.legend"),
      legendOptions: Object.entries(LEGEND_KEYS).map(([value, key]) => ({ value, label: t(key) })),
      legend: view.legend,
      legendOverlay: view.legend !== "none" ? { label: t("chart.legendOverlay"), checked: !!format.legendOverlay, command: "chart.legend.overlay" } : null,
      labelsLabel: t("chart.element.labels"),
      labelOptions,
      labelValue,
      axisChecks: format.hasAxes
        ? [
            { label: t("chart.axis.horizontal"), checked: !!horizontal.visible, command: "chart.axis.horizontal" },
            { label: t("chart.axis.vertical"), checked: !!vertical.visible, command: "chart.axis.vertical" },
            { label: t("chart.gridlines.horizontal"), checked: !!vertical.gridlines, command: "chart.gridlines.horizontal" },
            { label: t("chart.gridlines.vertical"), checked: !!horizontal.gridlines, command: "chart.gridlines.vertical" },
          ]
        : null,
      // ---- Data ----
      dataHeading: t("chart.dataHeading"),
      dataSummary: t("chart.dataSummary", { series: view.series.length, rows: view.labels.length }),
      editData: t("chart.editDataEllipsis"),
      formatSections: [],
    };

    if (format.hasAxes) {
      // ---- Axes ----
      const verticalSection = axisFields(t("chart.axis.verticalHeading"), "vertical", vertical, editable, format);
      const horizontalSection = axisFields(t("chart.axis.horizontalHeading"), "horizontal", horizontal, editable, format);
      if (verticalSection) model.formatSections.push(verticalSection);
      if (horizontalSection) model.formatSections.push(horizontalSection);
    }

    // ---- Series and Text: pick what to format, then format it ----
    const seriesSection = renderSeriesSection(kit, view, seriesState);
    const textSection = renderTextSection(kit, view, textState);
    if (seriesSection) model.formatSections.push(seriesSection);
    if (textSection) model.formatSections.push(textSection);
    commit(() => chartPanelSlice.set(scope, (state) => ({ model, revision: state.revision + 1 })));
  }

  function ensure() {
    if (chartPanelSlice.get(scope).shell) return;
    chartPanelSlice.set(scope, { shell: { title: t("chart.panelTitle"), intro: t("chart.panelIntro"), close: t("chart.close") } });
  }

  /** Opens the panel on the chart at `target` (default: the selected chart),
   *  at `at` — a section name (`series`, `text`) — or at the top. */
  function open(target: string | null | undefined = io.selection()?.node, at = ""): boolean {
    if (!io.bridge.view(target)) return false;
    ensure();
    node = target;
    commit(() => chartPanelSlice.set(scope, { open: true }));
    note("");
    render();
    const el = panelEl();
    const sectionEl = at ? el?.querySelector<HTMLElement>(`[data-chart-section="${at}"]`) : null;
    sectionEl?.scrollIntoView?.({ block: "start" });
    (sectionEl?.querySelector<HTMLElement>("select, input, button") ?? el?.querySelector<HTMLElement>('[data-chart-control="type"]'))?.focus({
      preventScroll: !!sectionEl,
    });
    return true;
  }

  function close() {
    if (!isOpen()) return;
    const hadFocus = !!panelEl()?.contains(document.activeElement);
    commit(() => chartPanelSlice.set(scope, { open: false }));
    node = null;
    lastJson = "";
    if (hadFocus) io.returnFocus?.();
  }

  /** Follows the selection to another chart, closes when its chart is gone,
   *  and redraws after any change to it — but never under a field being
   *  typed in. */
  function sync() {
    if (!isOpen()) return;
    const selected = io.selection();
    if (selected?.kind === "chart" && selected.node !== node && io.bridge.view(selected.node)) {
      node = selected.node;
      render();
      return;
    }
    const current = io.bridge.view(node);
    if (!current) {
      close();
      return;
    }
    if (current.json === lastJson) return;
    const el = panelEl();
    const typing = !!el?.contains(document.activeElement) && document.activeElement instanceof HTMLInputElement && ["text", "number"].includes(document.activeElement.type);
    if (typing) return;
    const focusedControl = (document.activeElement as HTMLElement | null)?.dataset?.chartControl;
    render();
    if (focusedControl) panelEl()?.querySelector<HTMLElement>(`[data-chart-control="${focusedControl}"]`)?.focus({ preventScroll: true });
  }

  const handlers = chartPanelHandlers(scope);
  handlers.run = run;
  handlers.writeTitle = (text: string) => void io.bridge.write(node, (patch) => ({ ...patch, title: text })).then(render);
  handlers.close = close;

  return { open, close, sync, isOpen, node: () => node, render };
}
