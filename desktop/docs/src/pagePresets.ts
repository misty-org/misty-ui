// SPDX-License-Identifier: Apache-2.0

import { bindRadioGroup } from "./radioGroup";

export interface PresetMeasure {
  read(value: string): number | null;
  format(twips: number): string;
}

export interface PagePresetsOptions {
  el: <T extends HTMLElement = HTMLElement>(id: string) => T | null;
  measure: PresetMeasure;
  orientation: () => string | null;
  updatePreview: () => void;
}

export interface PagePresets {
  reflect(): void;
}

export const PAPER_PRESETS: Readonly<Record<string, readonly number[]>> = Object.freeze({ letter: [12240, 15840], legal: [12240, 20160], a4: [11906, 16838], a5: [8391, 11906] });
export const MARGIN_PRESETS: Readonly<Record<string, readonly number[]>> = Object.freeze({ normal: [1440, 1440, 1440, 1440], narrow: [720, 720, 720, 720], moderate: [1440, 1440, 1080, 1080], wide: [1440, 1440, 2880, 2880] });

export const PRESET_TOLERANCE_TWIPS = 57;

export function matchPreset(presets: Readonly<Record<string, readonly number[]>>, values: readonly (number | null)[], tolerance: number = PRESET_TOLERANCE_TWIPS): string {
  return (
    Object.entries(presets).find(([, candidate]) =>
      candidate.every((value, index) => Number.isFinite(values[index]) && Math.abs(value - (values[index] as number)) <= tolerance),
    )?.[0] ?? "custom"
  );
}

export function mountPagePresets({ el, measure, orientation, updatePreview }: PagePresetsOptions): PagePresets {
  const paper = el<HTMLSelectElement>("pagePaperPreset")!;
  const customSize: HTMLElement | null = el("pageCustomSize");
  const dimensions = ["pageWidth", "pageHeight"].map((id) => el<HTMLInputElement>(id)!);
  const edges = ["pageMarginTop", "pageMarginBottom", "pageMarginLeft", "pageMarginRight"].map((id) => el<HTMLInputElement>(id)!);
  const read = (fields: HTMLInputElement[]) => fields.map((field) => measure.read(field.value));
  const oriented = (values: readonly number[]): readonly number[] => (orientation() === "landscape" ? [...values].reverse() : values);
  const margins = bindRadioGroup(el("pageMarginsPreset"), {
    attr: "data-margins",
    onSelect: (value) => {
      const preset = MARGIN_PRESETS[value];
      if (preset) fill(edges, preset);
      else edges[0]?.focus();
    },
  });
  function reflectCustom() {
    if (customSize) customSize.hidden = paper.value !== "custom";
  }
  function reflect() {
    paper.value = matchPreset(Object.fromEntries(Object.entries(PAPER_PRESETS).map(([key, value]) => [key, oriented(value)])), read(dimensions));
    margins!.reflect(matchPreset(MARGIN_PRESETS, read(edges)));
    reflectCustom();
  }
  function fill(fields: HTMLInputElement[], values: readonly number[]) {
    fields.forEach((field, index) => {
      field.value = measure.format(values[index]!);
    });
    updatePreview();
  }
  paper.addEventListener("change", () => {
    const preset = PAPER_PRESETS[paper.value];
    if (preset) fill(dimensions, oriented(preset));
    reflectCustom();
  });
  for (const field of edges) field.addEventListener("input", () => margins!.reflect(matchPreset(MARGIN_PRESETS, read(edges))));
  for (const field of dimensions) field.addEventListener("input", () => {
    paper.value = matchPreset(Object.fromEntries(Object.entries(PAPER_PRESETS).map(([key, value]) => [key, oriented(value)])), read(dimensions));
    if (customSize) customSize.hidden = false;
  });
  return { reflect };
}
