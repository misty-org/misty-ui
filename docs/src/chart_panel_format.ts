// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// The chart settings panel's formatting sections: one series' type, axis,
// colour, line, number format, trendline and error bars; the chart's text
// fonts; and each axis' title and number format.
//
// ONLYOFFICE keeps these in Chart ▸ Advanced Settings (`common/main/lib/view/
// ChartSettingsDlg.js`: Vertical/Horizontal Axis tabs carry the axis title and
// the label number format) and in its Chart Type dialog's combo table (one row
// per series: type, secondary axis). Word puts them in the Format pane, per
// selected element. Both make the reader pick WHAT to format first and then
// show only the controls that element has — so does this: a series picker,
// then that series' controls; an element picker, then its font. A control the
// element cannot use is not shown, rather than shown dead.
//
// Every write goes through the one bridge (`chart_commands.mjs`), as one
// undoable change, and a refusal is said in the panel's note line.
//
// Cost: O(series + controls) DOM work per render, no engine reads of its own.
import { CHART_TYPE_KEYS, DASH_KEYS, ERROR_BAR_DEFAULTS, ERROR_BAR_KEYS, TRENDLINE_KEYS } from "./chart_commands";
import type { ChartAxisFormat, ChartFont, ChartFormat, ChartSeriesErrorBars, ChartSeriesFormat, ChartSeriesTrendline, ChartView } from "./chart_commands";

type KeyMap = Readonly<Record<string, string | undefined>>;

export type ChartPanelTranslate = (key: string, params?: Record<string, unknown>) => string;

export type ChartPanelAxis = ChartAxisFormat;

export type ChartPanelTrendline = ChartSeriesTrendline;

export type ChartPanelErrorBars = ChartSeriesErrorBars;

export type ChartPanelSeriesFormat = ChartSeriesFormat;

export type ChartPanelFont = ChartFont;

export type ChartPanelFormat = ChartFormat;

export type ChartPanelView = ChartView;

export interface ChartSelectOption {
  value?: string;
  label?: string;
  group?: string;
  options?: { value: string; label: string }[];
}

export type ChartFormatChange = Record<string, unknown>;

export interface ChartPanelKit {
  t: ChartPanelTranslate;
  editable: boolean;
  reason: string;
  titleLimit: number;
  render: () => void;
  writeFormat: (change: ChartFormatChange) => void;
}

/** A select the panel renders: its options, the one picked, and what a change does. */
export interface ChartSelectControl {
  kind: "select";
  options: ChartSelectOption[];
  value: string;
  disabled: boolean;
  title?: string;
  control?: string;
  onChange: (value: string) => void;
}

/** The number-format control: the presets, Custom, and the code field Custom reveals. */
export interface ChartNumberFormatControl {
  kind: "numberFormat";
  select: ChartSelectControl;
  custom: { value: string; disabled: boolean; control: string; label: string };
  onCustom: (code: string) => void;
}

/** A colour well with its Automatic button. */
export interface ChartColorControl {
  kind: "color";
  value: string;
  disabled: boolean;
  control: string;
  label: string;
  automatic: string;
  onChange: (color: string) => void;
}

/** A field that writes on change: a number, or text. */
export interface ChartInputControl {
  kind: "input";
  type: "number" | "text";
  value: string;
  disabled: boolean;
  control?: string;
  axis?: string;
  min?: number;
  max?: number;
  step?: number;
  maxLength?: number;
  placeholder?: string;
  inputMode?: "decimal";
  list?: string;
  spellCheck?: boolean;
  label?: string;
  blurOnEnter?: boolean;
  onChange: (value: string) => void;
}

export type ChartFieldControl = ChartSelectControl | ChartNumberFormatControl | ChartColorControl | ChartInputControl;

/** A labelled control (`.dialog-field`). */
export interface ChartFieldItem {
  kind: "field";
  label: string;
  control: ChartFieldControl;
}

/** A checkbox row (`.chart-panel-check`). */
export interface ChartCheckItem {
  kind: "check";
  label: string;
  checked: boolean;
  disabledReason: string;
  onChange: (checked: boolean) => void;
}

/** Bold and italic, as pressed buttons. */
export interface ChartFontTogglesItem {
  kind: "fontToggles";
  label: string;
  toggles: { key: string; icon: string; label: string; pressed: boolean; control: string; disabled: boolean; onToggle: () => void }[];
}

export type ChartFormatItem =
  | ChartFieldItem
  | ChartCheckItem
  | ChartFontTogglesItem
  | { kind: "grid2"; fields: ChartFieldItem[] }
  | { kind: "checks"; checks: ChartCheckItem[] };

/** One section the panel renders under its heading (`fieldset.chart-panel-section`). */
export interface ChartFormatSection {
  key: string;
  heading: string;
  section?: string;
  items: ChartFormatItem[];
  /** The font field's suggestions, rendered once beside it. */
  faces?: readonly string[];
}

const field = (label: string, control: ChartFieldControl): ChartFieldItem => ({ kind: "field", label, control });

const checkbox = (label: string, checked: boolean | undefined, onChange: (checked: boolean) => void, disabledReason = ""): ChartCheckItem => ({
  kind: "check",
  label,
  checked: !!checked,
  disabledReason,
  onChange,
});

/** Number-format presets and their keys. The engine publishes the codes
 *  (`format.numberFormats`); this names them. */
export const NUMBER_FORMAT_KEYS: Readonly<Record<string, string>> = Object.freeze({
  General: "chart.numFmt.general",
  0: "chart.numFmt.integer",
  "0.00": "chart.numFmt.decimal",
  "#,##0": "chart.numFmt.thousands",
  "#,##0.00": "chart.numFmt.thousandsDecimal",
  "0%": "chart.numFmt.percent",
  "0.00%": "chart.numFmt.percentDecimal",
  "$#,##0.00": "chart.numFmt.dollar",
  "€#,##0.00": "chart.numFmt.euro",
  "0.00E+00": "chart.numFmt.scientific",
});

/** What an error bar's amount field means, per kind. */
export const ERROR_BAR_AMOUNT_KEYS: Readonly<Record<string, string>> = Object.freeze({
  fixedVal: "chart.errorBars.amountFixed",
  percentage: "chart.errorBars.amountPercent",
  stdDev: "chart.errorBars.amountStdDev",
});

/** Which side of the point error bars extend to. */
export const ERROR_BAR_TYPE_KEYS: Readonly<Record<string, string>> = Object.freeze({
  both: "chart.errorBars.both",
  plus: "chart.errorBars.plus",
  minus: "chart.errorBars.minus",
});

/** The text elements a font applies to, and their keys, in Word's order. */
export const FONT_TARGET_KEYS: Readonly<Record<string, string>> = Object.freeze({
  chart: "chart.font.wholeChart",
  title: "chart.element.title",
  legend: "chart.element.legend",
  horizontalAxis: "chart.axis.horizontal",
  verticalAxis: "chart.axis.vertical",
});

/** Faces offered in the font field's suggestions; any installed face may be
 *  typed. Word's and ONLYOFFICE's chart defaults first. */
const SUGGESTED_FACES = ["Calibri", "Calibri Light", "Arial", "Cambria", "Georgia", "Times New Roman", "Verdana", "Segoe UI", "Inter"];

/** "" for General/automatic, else the code — the one spelling a select and
 *  the engine share. */
function formatValue(code: string | undefined): string {
  return !code || code === "General" ? "General" : code;
}

/**
 * Builds the number-format control: the presets, the current code when it is
 * none of them, and Custom, which reveals a code field.
 *
 * @param {object} kit
 * @param {string} current  the code in use, "" for General
 * @param {string[]} presets
 * @param {(code: string) => void} onChange  "" means General
 * @param {string} control  the `data-chart-control` name
 */
export function numberFormatControl(
  kit: ChartPanelKit,
  current: string,
  presets: string[],
  onChange: (code: string) => void,
  control: string,
): ChartNumberFormatControl {
  const { t } = kit;
  const value = formatValue(current);
  const options: ChartSelectOption[] = (presets.length ? presets : Object.keys(NUMBER_FORMAT_KEYS)).map((code) => ({
    value: code,
    label: NUMBER_FORMAT_KEYS[code] ? `${t(NUMBER_FORMAT_KEYS[code])} — ${code}` : code,
  }));
  const known = options.some((option) => option.value === value);
  if (!known) options.push({ value, label: value });
  options.push({ value: CUSTOM_FORMAT, label: t("chart.numFmt.custom") });
  return {
    kind: "numberFormat",
    select: {
      kind: "select",
      options,
      value,
      disabled: !kit.editable,
      control,
      onChange: (next) => onChange(next === "General" ? "" : next),
    },
    custom: { value: value === "General" ? "" : value, disabled: !kit.editable, control: `${control}Code`, label: t("chart.numFmt.code") },
    onCustom: (code) => onChange(code.trim()),
  };
}

/** The select value that reveals the code field. */
export const CUSTOM_FORMAT = "\u0000custom";

/** An axis' title field and, for a numeric axis, its number format. */
export function axisFormatFields(
  kit: ChartPanelKit,
  role: string,
  axis: ChartPanelAxis,
  format: ChartPanelFormat,
): ChartFormatItem[] {
  const { t } = kit;
  const items: ChartFormatItem[] = [
    field(t("chart.axisTitle.label"), {
      kind: "input",
      type: "text",
      value: axis.title ?? "",
      placeholder: t("chart.axisTitle.none"),
      maxLength: kit.titleLimit,
      disabled: !kit.editable,
      control: `${role}AxisTitle`,
      blurOnEnter: true,
      onChange: (title) => kit.writeFormat({ [`${role}Axis`]: { title } }),
    }),
  ];
  if (axis.numeric) {
    items.push(
      field(
        t("chart.numFmt.label"),
        numberFormatControl(
          kit,
          axis.numberFormat ?? "",
          format.numberFormats ?? [],
          (code) => kit.writeFormat({ [`${role}Axis`]: { numberFormat: code } }),
          `${role}AxisNumberFormat`,
        ),
      ),
    );
  }
  return items;
}

/** A colour well with an Automatic button beside it. */
function colorControl(
  kit: ChartPanelKit,
  value: string | undefined,
  onChange: (color: string) => void,
  control: string,
  label: string,
): ChartColorControl {
  return {
    kind: "color",
    value: /^#[0-9a-f]{6}$/i.test(value ?? "") ? (value as string) : "#000000",
    disabled: !kit.editable,
    control,
    label,
    automatic: kit.t("chart.color.automatic"),
    onChange,
  };
}

/** A small number field that writes on change. */
function numberField(
  kit: ChartPanelKit,
  value: string | number | null | undefined,
  { min, max, step }: { min: number; max: number; step: number },
  onChange: (value: number) => void,
  control: string,
): ChartInputControl {
  return {
    kind: "input",
    type: "number",
    min,
    max,
    step,
    value: value === "" || value == null ? "" : String(value),
    disabled: !kit.editable,
    control,
    onChange: (text) => {
      const number = Number(text);
      if (text !== "" && Number.isFinite(number)) onChange(number);
    },
  };
}

/** A select of `options`, picked at `value`. */
function select(options: ChartSelectOption[], value: string, onChange: (value: string) => void, control: string, disabled = false): ChartSelectControl {
  return { kind: "select", options, value, disabled, control, onChange };
}

/**
 * The Series section: pick a series, then its type and axis (in a chart that
 * can combine), colour, line, number format, trendline and error bars.
 *
 * @param {object} kit       the panel's builders and writer
 * @param {object} view      the engine's chart view
 * @param {{index: number}} state  the picked series, kept across renders
 */
export function renderSeriesSection(kit: ChartPanelKit, view: ChartPanelView, state: { index: number }): ChartFormatSection | null {
  const { t } = kit;
  const format = view.format ?? {};
  const series = format.series ?? [];
  if (series.length === 0) return null;
  if (state.index >= series.length) state.index = 0;
  const items: ChartFormatItem[] = [];
  const picker = select(
    series.map((entry, index) => ({ value: String(index), label: entry.name || t("chart.seriesFallback", { n: index + 1 }) })),
    String(state.index),
    (value) => {
      state.index = Number(value);
      kit.render();
    },
    "series",
  );
  items.push(field(t("chart.seriesPicker"), picker));

  const entry = series[state.index];
  const index = state.index;
  const write = (change: ChartFormatChange) => kit.writeFormat({ series: [{ index, ...change }] });

  // Type and axis: only where a series may differ from its neighbours.
  const combinable = format.combinable ?? [];
  const canCombine = series.length >= 2 && series.every((other) => combinable.includes(other.kind));
  if (canCombine) {
    const kind = select(
      combinable.map((token) => ({ value: token, label: t((CHART_TYPE_KEYS as KeyMap)[token] ?? "chart.kind.column") })),
      entry.kind,
      (token) => write({ kind: token }),
      "seriesKind",
      !kit.editable,
    );
    items.push(field(t("chart.seriesType"), kind));
    items.push(checkbox(t("chart.secondaryAxis"), entry.secondary, (on) => write({ secondary: on }), kit.editable ? "" : kit.reason));
  }

  items.push(
    field(
      entry.hasLine ? t("chart.lineColor") : t("chart.fillColor"),
      colorControl(kit, entry.color, (color) => write({ color }), "seriesColor", t("chart.seriesColor")),
    ),
  );
  if (entry.hasLine) {
    const width = numberField(kit, entry.lineWidth || "", { min: 0.25, max: 20, step: 0.25 }, (pt) => write({ lineWidth: pt }), "seriesLineWidth");
    const dash = select(
      (format.dashes ?? Object.keys(DASH_KEYS)).map((token) => ({ value: token, label: t((DASH_KEYS as KeyMap)[token] ?? "chart.dash.solid") })),
      entry.dash || "solid",
      (token) => write({ dash: token }),
      "seriesDash",
      !kit.editable,
    );
    items.push({ kind: "grid2", fields: [field(t("chart.lineWidth"), width), field(t("chart.dashType"), dash)] });
  }

  const numFmt = numberFormatControl(
    kit,
    entry.numberFormat ?? "",
    format.numberFormats ?? [],
    (code) => write({ numberFormat: code }),
    "seriesNumberFormat",
  );
  items.push(field(t("chart.numFmt.values"), numFmt));

  if (entry.admitsTrendline) {
    const trend: ChartPanelTrendline = entry.trendline ?? { kind: "none" };
    const kind = select(
      Object.entries(TRENDLINE_KEYS).map(([value, key]) => ({ value, label: t(key) })),
      trend.kind || "none",
      (value) =>
        write({
          trendline: value === "none" ? { kind: value } : { kind: value, order: trend.order || 2, period: trend.period || 2 },
        }),
      "trendline",
      !kit.editable,
    );
    items.push(field(t("chart.element.trendline"), kind));
    if (trend.kind === "poly") {
      items.push(
        field(
          t("chart.trendline.order"),
          numberField(kit, trend.order || 2, { min: 2, max: 6, step: 1 }, (order) => write({ trendline: { kind: "poly", order } }), "trendlineOrder"),
        ),
      );
    }
    if (trend.kind === "movingAvg") {
      items.push(
        field(
          t("chart.trendline.period"),
          numberField(kit, trend.period || 2, { min: 2, max: 255, step: 1 }, (period) => write({ trendline: { kind: "movingAvg", period } }), "trendlinePeriod"),
        ),
      );
    }
    if (trend.kind && trend.kind !== "none" && trend.kind !== "movingAvg") {
      const off = kit.editable ? "" : kit.reason;
      items.push({
        kind: "checks",
        checks: [
          checkbox(t("chart.trendline.equation"), trend.equation, (on) => write({ trendline: { kind: trend.kind, equation: on } }), off),
          checkbox(t("chart.trendline.rSquared"), trend.rSquared, (on) => write({ trendline: { kind: trend.kind, rSquared: on } }), off),
        ],
      });
    }
  }

  if (entry.admitsErrorBars) {
    const bars: ChartPanelErrorBars = entry.errorBars ?? { kind: "none" };
    const offered = Object.keys(ERROR_BAR_KEYS).filter((value) => value !== "cust" || bars.kind === "cust");
    const kind = select(
      offered.map((value) => ({ value, label: t((ERROR_BAR_KEYS as Readonly<Record<string, string>>)[value]) })),
      bars.kind || "none",
      (value) =>
        write({
          errorBars:
            value === "none"
              ? { kind: value }
              : { kind: value, value: (ERROR_BAR_DEFAULTS as KeyMap)[value] ?? "", type: bars.type || "both" },
        }),
      "errorBars",
      !kit.editable || bars.kind === "cust",
    );
    if (bars.kind === "cust") kind.title = t("chart.errorBars.custReadOnly");
    items.push(field(t("chart.element.errorBars"), kind));
    if (["fixedVal", "percentage", "stdDev"].includes(bars.kind)) {
      const amount: ChartInputControl = {
        kind: "input",
        type: "text",
        inputMode: "decimal",
        value: bars.value ?? "",
        disabled: !kit.editable,
        control: "errorBarValue",
        onChange: (text) => write({ errorBars: { kind: bars.kind, value: text.trim(), type: bars.type || "both" } }),
      };
      const direction = select(
        Object.entries(ERROR_BAR_TYPE_KEYS).map(([value, key]) => ({ value, label: t(key) })),
        bars.type || "both",
        (value) => write({ errorBars: { kind: bars.kind, value: bars.value, type: value } }),
        "errorBarType",
        !kit.editable,
      );
      items.push({ kind: "grid2", fields: [field(t(ERROR_BAR_AMOUNT_KEYS[bars.kind]), amount), field(t("chart.errorBars.direction"), direction)] });
    }
  }
  return { key: "series", heading: t("chart.seriesHeading"), section: "series", items };
}


/**
 * The Text section: pick an element, then its font face, size, bold, italic
 * and colour — Word's Home ▸ Font group on a selected chart element.
 *
 * @param {object} kit
 * @param {object} view
 * @param {{target: string}} state  the picked element, kept across renders
 */
export function renderTextSection(kit: ChartPanelKit, view: ChartPanelView, state: { target: string }): ChartFormatSection | null {
  const { t } = kit;
  const fonts = view.format?.fonts;
  if (!fonts) return null;
  const targets = Object.keys(FONT_TARGET_KEYS).filter((key) => key === "chart" || fonts[key]?.present);
  if (!targets.includes(state.target)) state.target = "chart";
  const items: ChartFormatItem[] = [];
  const picker = select(
    targets.map((key) => ({ value: key, label: t(FONT_TARGET_KEYS[key]) })),
    state.target,
    (value) => {
      state.target = value;
      kit.render();
    },
    "fontTarget",
  );
  items.push(field(t("chart.font.element"), picker));

  const font: ChartPanelFont = fonts[state.target] ?? {};
  const write = (change: ChartFormatChange) => kit.writeFormat({ fonts: { [state.target]: change } });

  const face: ChartInputControl = {
    kind: "input",
    type: "text",
    value: font.typeface ?? "",
    disabled: !kit.editable,
    control: "fontFace",
    list: "chartFontFaces",
    spellCheck: false,
    blurOnEnter: true,
    onChange: (text) => write({ typeface: text.trim() }),
  };
  const size = numberField(kit, font.size || "", { min: 1, max: 4000, step: 0.5 }, (pt) => write({ size: pt }), "fontSize");
  items.push({ kind: "grid2", fields: [field(t("chart.font.face"), face), field(t("chart.font.size"), size)] });

  items.push({
    kind: "fontToggles",
    label: t("chart.font.style"),
    toggles: ([
      ["bold", "format_bold", t("chart.font.bold")],
      ["italic", "format_italic", t("chart.font.italic")],
    ] as ["bold" | "italic", string, string][]).map(([key, icon, label]) => ({
      key,
      icon,
      label,
      pressed: !!font[key],
      control: `font${key[0].toUpperCase()}${key.slice(1)}`,
      disabled: !kit.editable,
      onToggle: () => write({ [key]: !font[key] }),
    })),
  });
  items.push(field(t("chart.font.color"), colorControl(kit, font.color, (color) => write({ color }), "fontColor", t("chart.font.color"))));
  return { key: "text", heading: t("chart.textHeading"), section: "text", items, faces: SUGGESTED_FACES };
}
