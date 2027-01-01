// SPDX-License-Identifier: Apache-2.0

import { t } from "./i18n";
import { readPref, writePref } from "./prefs";
import { currentScope, defineLocal, defineSlice } from "./scope";

export interface MeasurementUnitRow {
  id: string;
  suffix: string;
  decimalPlaces: number;
  stepTwip: number;
}

export interface MeasurementUnitsEngine {
  measurementUnits?: () => string;
  defaultMeasurementUnit: (region: string) => string;
  decimalSeparatorForLanguage?: (languageTag: string) => string;
  parseMeasurement: (text: string, unitId: string) => number;
  formatMeasurement: (twips: number, unitId: string, separator: string) => string;
}

export interface MeasurementUnitsIo {
  engine: MeasurementUnitsEngine;
  select?: HTMLSelectElement | null;
  locale: () => string;
  region?: () => string;
  onChanged: () => void;
  setStatus: (text: string, kind?: string) => void;
  openChooser: () => void;
  view?: { localStorage: Storage };
}

export interface RefusalContext {
  field?: string;
  value?: unknown;
}

export const measurementUnitsSlice = defineSlice("measurementUnits", () => ({
  units: [] as readonly { value: string; label: string }[],
  value: "",
}));

export const measurementUnitsLocal = defineLocal("measurementUnits", () => ({
  choose: (_id: string) => {},
}));

export const UNIT_PREF_KEY = "misty-docs.measurementUnit";

const UNIT_LABEL_KEYS: Readonly<Record<string, string>> = Object.freeze({
  cm: "units.cm",
  mm: "units.mm",
  inch: "units.inch",
  point: "units.point",
  pica: "units.pica",
});

export function unitLabel(id: string): string {
  const key = UNIT_LABEL_KEYS[id];
  return key ? t(key) : id;
}

const REFUSAL_KEYS: Readonly<Record<string, string>> = Object.freeze({
  "no number": "units.refused.empty",
  "not a number": "units.refused.notANumber",
  "unknown unit": "units.refused.unknownUnit",
  "too many digits": "units.refused.tooPrecise",
  "out of range": "units.refused.outOfRange",
});

export function refusalText(message: unknown, { field = "", value = "" }: RefusalContext = {}): string {
  const reason = String(message ?? "").replace(/^measurement:\s*/, "");
  const key = REFUSAL_KEYS[reason] ?? "units.refused.unreadable";
  return t(key, { field: field || t("units.refused.field"), value: String(value ?? "").trim() });
}

export function fieldName(input: HTMLInputElement | null | undefined): string {
  const aria = input?.getAttribute?.("aria-label");
  if (aria) return aria.trim();
  const label = input?.labels?.[0];
  if (!label) return "";
  let words = "";
  for (const node of label.childNodes) if (node.nodeType === 3) words += node.textContent ?? "";
  return words.trim();
}

export function createMeasurementUnits(io: MeasurementUnitsIo) {
  const scope = currentScope();
  const view = io.view ?? undefined;
  let rows: MeasurementUnitRow[] | null = null;
  let byId: Map<string, MeasurementUnitRow> | null = null;
  let chosen: string | null = null;

  function ensure(): boolean {
    if (rows) return true;
    if (typeof io.engine?.measurementUnits !== "function") return false;
    let serialised: string;
    try {
      serialised = io.engine.measurementUnits();
    } catch {
      return false;
    }
    const parsed = JSON.parse(serialised) as MeasurementUnitRow[];
    rows = parsed;
    byId = new Map(parsed.map((row) => [row.id, row]));
    chosen = resolve(readPref(UNIT_PREF_KEY, "", view));
    return true;
  }

  function resolve(stored: string | null): string {
    if (stored !== null && byId!.has(stored)) return stored;
    const fallback = io.engine.defaultMeasurementUnit(io.region?.() || io.locale());
    return byId!.has(fallback) ? fallback : rows![0].id;
  }

  function unit(): MeasurementUnitRow | undefined {
    return ensure() ? byId!.get(chosen!) : undefined;
  }

  function separator(): string {
    if (typeof io.engine?.decimalSeparatorForLanguage !== "function") return ".";
    return io.engine.decimalSeparatorForLanguage(io.locale());
  }

  function format(twips: number | null | undefined): string {
    if (!ensure()) return "";
    const raw = io.engine.formatMeasurement(Math.round(twips ?? 0), chosen!, ".");
    return raw.includes(".") ? raw.replace(/\.?0+$/, "") || "0" : raw;
  }

  function display(twips: number | null | undefined): string {
    if (!ensure()) return "";
    return io.engine.formatMeasurement(Math.round(twips ?? 0), chosen!, separator());
  }

  function parse(text: unknown, field = ""): number | null {
    if (!ensure()) return null;
    try {
      return io.engine.parseMeasurement(String(text ?? ""), chosen!);
    } catch (error) {
      io.setStatus(refusalText((error as { message?: unknown } | null | undefined)?.message ?? error, { field, value: text }), "error");
      return null;
    }
  }

  function read(text: unknown): number | null {
    if (!ensure()) return null;
    try {
      return io.engine.parseMeasurement(String(text ?? ""), chosen!);
    } catch {
      return null;
    }
  }

  function setUnit(id: string): boolean {
    if (!ensure()) return false;
    if (!byId!.has(id) || id === chosen) return false;
    chosen = id;
    writePref(UNIT_PREF_KEY, chosen, view);
    reflect();
    io.onChanged();
    return true;
  }

  function reflect() {
    if (!ensure()) return;
    measurementUnitsSlice.set(scope, { units: rows!.map((row) => ({ value: row.id, label: unitLabel(row.id) })), value: chosen! });
  }

  measurementUnitsLocal(scope).choose = (id) => setUnit(id);
  reflect();

  return {
    unitId: () => (ensure() ? chosen : null),
    unit,
    units: (): MeasurementUnitRow[] => (ensure() ? rows! : []),
    separator,
    format,
    display,
    parse,
    read,
    parseField: (input: HTMLInputElement | null | undefined) => parse(input?.value, fieldName(input)),
    setUnit,
    reflect,
    applyToField: (input: HTMLInputElement | null | undefined) => {
      if (!input) return;
      const row = unit();
      if (!row) return;
      const min = Number(input.dataset.measureMinTwip ?? 0);
      const max = Number(input.dataset.measureMaxTwip ?? 0);
      input.step = format(row.stepTwip);
      input.min = format(min);
      if (max > 0) input.max = format(max);
      const suffix = input.parentElement?.querySelector<HTMLElement>("[data-measure-suffix]");
      if (suffix) suffix.textContent = row.suffix;
    },
    commands: () => [
      {
        id: "view.measurementUnits",
        label: t("units.command", { unit: unitLabel(ensure() ? chosen! : "") }),
        group: "View",
        kw: "measurement units centimetres centimeters millimetres inches points picas ruler page setup margins indent",
        noDoc: true,
        run: () => io.openChooser(),
      },
    ],
  };
}
