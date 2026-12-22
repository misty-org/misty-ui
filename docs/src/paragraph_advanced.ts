// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// RM-20: apply-now inspector using the existing transaction and policy route.
// Readers resolve the caret once per refresh, never once per border/control.
import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { t } from "./i18n";
import { currentScope, defineLocal, defineSlice, elementOf } from "./scope";

export type EndpointRange = [string, number, string, number];

export type BorderArguments = [string, string, number, number, number, number, number];

type ParagraphSetter = "setParagraphWidowControl" | "setParagraphContextualSpacing" | "setParagraphOutlineLevel";

export interface ParagraphAdvancedDeps {
  getDoc: () => WasmDocument | null;
  getSelection: () => { focus: { node: string } } | null | undefined;
  getEndpoints: () => EndpointRange | null;
  runToolbarEdit: (edit: (...range: EndpointRange) => EditResult, options?: { paragraphLevel: boolean }) => Promise<unknown>;
  onButton?: (el: Element, handler: (event: MouseEvent) => void) => void;
}

export interface ParagraphAdvancedCommand {
  id: string;
  label: string;
  group: string;
  kw: string;
  enabled: boolean;
  disabledReason: string;
  run: () => void;
}

interface BorderEdge {
  style: string;
  sizeEighthPoints?: number;
  spacePoints?: number;
}

interface ParagraphBorders {
  between?: BorderEdge;
  top?: BorderEdge;
  bottom?: BorderEdge;
  start?: BorderEdge;
  end?: BorderEdge;
}

interface ParagraphAdvancedState {
  rtlState: number;
  widowState: number;
  contextualState: number;
  outlineMixed: boolean;
  outlineLevel: number;
}

const BORDER_STYLES = new Set(['single','double','dotted','dashed','dotDash','dotDotDash']);
export function borderArguments(edge: string, color: string, style: string, width: string | number, padding: string | number): BorderArguments | null {
  const rgb = /^#[0-9a-f]{6}$/i.test(color) ? color.slice(1).match(/../g)!.map((v) => parseInt(v, 16)) : null;
  const w = Number(width), p = Number(padding);
  if (!BORDER_STYLES.has(style) || !rgb || !Number.isFinite(w) || w < 0.25 || w > 12 || !Number.isInteger(p) || p < 0 || p > 31) return null;
  return [edge, style, ...rgb, Math.round(w * 8), p] as BorderArguments;
}
/** A mixed-capable checkbox as it renders: on, off, or `indeterminate` (mixed). */
export interface MixedCheck {
  checked: boolean;
  indeterminate: boolean;
}

/** What the inspector's direction, pagination and border options show, from the caret's paragraphs (`reflect`)
 *  and from what is being typed. `hasRange` is null before the first reflect. */
export const paragraphAdvancedSlice = defineSlice("paragraphAdvanced", () => ({
  hasRange: null as boolean | null,
  runPressed: { rtl: "false", ltr: "false" } as Readonly<Record<"rtl" | "ltr", string>>,
  betweenPressed: false,
  imported: false,
  borderColor: "#000000",
  borderStyle: "single",
  borderWidth: "1",
  borderPadding: "0",
  direction: "false",
  widow: { checked: false, indeterminate: false } as MixedCheck,
  contextual: { checked: false, indeterminate: false } as MixedCheck,
  outline: "0",
}));

/** The options' handlers, for their components. */
export const paragraphAdvancedHooks = defineLocal("paragraphAdvanced", () => ({
  runDirection: (_rtl: boolean): void => {},
  direction: (_value: string): void => {},
  widow: (_on: boolean): void => {},
  contextual: (_on: boolean): void => {},
  outline: (_value: string): void => {},
  clearAll: (): void => {},
  border: (_edge: string): void => {},
}));

export function createParagraphAdvanced({ getDoc, getSelection, getEndpoints, runToolbarEdit }: ParagraphAdvancedDeps) {
  const scope = currentScope();
  const field = <T extends HTMLElement = HTMLElement>(name: string): T | null => elementOf<T>(scope, name);
  const state = () => paragraphAdvancedSlice.get(scope);
  async function apply(fn: (...range: EndpointRange) => EditResult) {
    await runToolbarEdit(fn, { paragraphLevel: true });
    reflect();
  }
  async function runDirection(rtl: boolean) {
    await runToolbarEdit((...range) => getDoc()!.setTextDirection(...range, rtl));
    reflect();
  }
  const hooks = paragraphAdvancedHooks(scope);
  hooks.runDirection = (rtl) => void runDirection(rtl);
  hooks.direction = (value) => {
    paragraphAdvancedSlice.set(scope, { direction: value });
    void apply((...range) => getDoc()!.setParagraphDirection(...range, value === 'true'));
  };
  const setFlag = (setter: ParagraphSetter, value: boolean | number) => void apply((...range) => (getDoc() as unknown as Record<ParagraphSetter, (...args: [...EndpointRange, boolean | number]) => EditResult>)[setter](...range, value));
  hooks.widow = (on) => {
    paragraphAdvancedSlice.set(scope, { widow: { checked: on, indeterminate: false } });
    setFlag('setParagraphWidowControl', on);
  };
  hooks.contextual = (on) => {
    paragraphAdvancedSlice.set(scope, { contextual: { checked: on, indeterminate: false } });
    setFlag('setParagraphContextualSpacing', on);
  };
  hooks.outline = (value) => {
    paragraphAdvancedSlice.set(scope, { outline: value });
    setFlag('setParagraphOutlineLevel', Number(value));
  };
  hooks.clearAll = () => void apply((...range) => getDoc()!.clearParagraphFormatting(...range));
  hooks.border = (edge) => {
    const now = state();
    const args = borderArguments(edge, now.borderColor, now.borderStyle, now.borderWidth, now.borderPadding);
    const styleField = field<HTMLSelectElement>('paraBorderStyle');
    styleField?.setCustomValidity(BORDER_STYLES.has(now.borderStyle) ? '' : t('paragraphAdvanced.importedNote'));
    if (args) void apply((...range) => getDoc()!.setParagraphBorderAdvanced(...range, ...args));
    else (styleField && !styleField.checkValidity() ? styleField : field<HTMLInputElement>('paraBorderWidth')?.checkValidity() ? field<HTMLInputElement>('paraBorderPadding') : field<HTMLInputElement>('paraBorderWidth'))?.reportValidity();
  };
  function reflect() {
    const doc = getDoc(), node = getSelection()?.focus.node;
    if (!doc || !node) return;
    const advanced = JSON.parse(doc.selectionParagraphAdvanced(...getEndpoints()!)) as ParagraphAdvancedState;
    const range = getEndpoints()!;
    const hasRange = range[0] !== range[2] || range[1] !== range[3];
    const runDirectionState = doc.textDirectionState(...range);
    const pressed = (value: number) => (runDirectionState === 2 ? 'mixed' : String(runDirectionState === value));
    const borders = JSON.parse(doc.paragraphBorders(node)) as ParagraphBorders;
    const edge = [borders.between, borders.top, borders.bottom, borders.start, borders.end].find((value) => value && !['none','nil'].includes(value.style));
    const style = edge?.style === 'dashSmallGap' ? 'dashed' : edge?.style === 'dashDotStroked' ? 'dotDash' : edge?.style;
    const imported = !!edge && !BORDER_STYLES.has(style as string);
    const patch: Partial<ReturnType<typeof state>> = {
      hasRange,
      runPressed: { rtl: pressed(1), ltr: pressed(0) },
      betweenPressed: !!borders.between && !['none','nil'].includes(borders.between.style),
      imported,
      widow: { checked: advanced.widowState === 1, indeterminate: advanced.widowState === 2 },
      contextual: { checked: advanced.contextualState === 1, indeterminate: advanced.contextualState === 2 },
    };
    if (edge) {
      const values: [string, 'borderStyle' | 'borderWidth' | 'borderPadding', string][] = [['paraBorderStyle', 'borderStyle', String(imported ? 'imported' : style)], ['paraBorderWidth', 'borderWidth', String((edge.sizeEighthPoints ?? 8) / 8)], ['paraBorderPadding', 'borderPadding', String(edge.spacePoints ?? 0)]];
      for (const [name, key, value] of values) {
        if (document.activeElement !== field(name)) patch[key] = value;
      }
    }
    if (document.activeElement !== field('paraDirection')) patch.direction = advanced.rtlState === 2 ? '' : String(advanced.rtlState === 1);
    if (document.activeElement !== field('paraOutline')) patch.outline = advanced.outlineMixed ? '' : String(advanced.outlineLevel);
    paragraphAdvancedSlice.set(scope, patch);
  }
  function commands(): ParagraphAdvancedCommand[] {
    const range = getSelection() ? getEndpoints() : null;
    const hasRange = !!range && (range[0] !== range[2] || range[1] !== range[3]);
    return ([['paragraphAdvanced.runRtl', true], ['paragraphAdvanced.runLtr', false]] as [string, boolean][]).map(([key, rtl]) => ({
      id: `format.direction.${rtl ? 'rtl' : 'ltr'}`, label: t(key), group: 'Format',
      kw: 'selected text direction rtl ltr bidi arabic hebrew', enabled: hasRange, disabledReason: t('paragraphAdvanced.selectText'),
      run: () => {
        if (state().hasRange !== false) void runDirection(rtl);
      },
    }));
  }
  return { reflect, commands };
}
