// SPDX-License-Identifier: Apache-2.0
// Character authoring owns its UI; the engine owns
// properties and history.
import { has, t } from './i18n';
import { defineModal } from './modal';

function borderArguments(
  edges: string,
  colorHex: string,
  style: string,
  widthPt: string,
  spacePt: number,
): [string, string, number, number, number, number, number] | null {
  if (!style || style === 'imported') return null;
  const clean = colorHex.replace(/^#/, '');
  const r = parseInt(clean.slice(0, 2) || '0', 16) || 0;
  const g = parseInt(clean.slice(2, 4) || '0', 16) || 0;
  const b = parseInt(clean.slice(4, 6) || '0', 16) || 0;
  const eighthPts = Math.max(2, Math.round((Number(widthPt) || 1) * 8));
  return [edges, style, r, g, b, eighthPts, spacePt];
}
import { commit, currentScope, defineLocal, defineSlice } from './scope';
import { reflectControl } from './controlState';
import { onButton } from './popoverManager';
import type { EditResult, WasmDocument } from '../pkg/misty_docs_wasm';
export const LIGATURE_MODES = Object.freeze(['none','standard','contextual','standardContextual','historical','standardHistorical','contextualHistorical','standardContextualHistorical','discretional','standardDiscretional','contextualDiscretional','standardContextualDiscretional','historicalDiscretional','standardHistoricalDiscretional','contextualHistoricalDiscretional','all']);
const UNITS: Readonly<Record<string, number>> = Object.freeze({characterSpacingTwips:20, characterScalePercent:1, positionHalfPoints:2, kerningHalfPoints:2});
export function characterNumber(key: string, value: string): number | null {
  const number = Number(value), factor = UNITS[key];
  if (value === '') return null;
  if (!factor || !Number.isFinite(number) || Math.abs(number * factor - Math.round(number * factor)) > 1e-7) throw new RangeError(key);
  const result = Math.round(number * factor);
  const [min,max] = key === 'characterScalePercent' ? [1,600] : key === 'kerningHalfPoints' ? [0,65534] : [-31680,31680];
  if (result < min || result > max) throw new RangeError(key);
  return result;
}

export interface CharacterBorderColor {
  r: number;
  g: number;
  b: number;
}

export interface CharacterBorder {
  style?: string;
  color?: CharacterBorderColor;
  themeColor?: unknown;
  sizeEighthPoints?: number;
  spacePoints?: number;
  [key: string]: unknown;
}

export type CharacterPatch = Record<string, unknown> & { border?: CharacterBorder | null; ligatures?: string | null };

export interface PendingFormat {
  bold?: boolean | null;
  italic?: boolean | null;
  underline?: boolean | null;
  strike?: boolean | null;
  sizeHalfPoints?: number | null;
  color?: string | null;
  highlight?: string | null;
  vertAlign?: string | null;
  font?: string | null;
  underlineStyle?: string | null;
  underlineColor?: string | null;
  character?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface FontAdvancedCaret {
  node: string;
  offset: number;
}

export function typeArmedCharacter(doc: WasmDocument, focus: FontAdvancedCaret, text: string, pf: PendingFormat, session: number, mode: string): EditResult {
  return doc.typeCharacterText(focus.node, focus.offset, text, pf.bold, pf.italic, pf.underline, pf.strike, pf.sizeHalfPoints, pf.color, pf.highlight, pf.vertAlign, pf.font, session, pf.underlineStyle, pf.underlineColor, JSON.stringify(pf.character ?? {}), mode === 'suggesting', new Date().toISOString());
}

export type CharacterRangeEdit = (sn: string, so: number, en: string, eo: number) => EditResult;

export interface FontAdvancedCommand {
  id: string;
  label: string;
  group: string;
  kw: string;
  enabled: boolean;
  disabledReason: string;
  run: () => unknown;
}

export interface FontAdvancedIo {
  blockMutationInViewing(): boolean;
  hasRange(): boolean | null;
  runToolbarEdit(fn: CharacterRangeEdit, options: { allowInSuggesting: boolean }): unknown;
  getReviewMode(): string;
  getDoc(): WasmDocument | null;
  getPendingFormat(): PendingFormat | null | undefined;
  setPendingFormat(format: PendingFormat): void;
  updateToolbar(): void;
  getSelection(): unknown;
  getEndpoints(): [string, number, string, number] | null;
  fallbackFocus?: () => HTMLElement | null;
}

export function applyCharacterPatch(io: FontAdvancedIo, character: CharacterPatch): unknown {
  if (io.blockMutationInViewing()) return;
  if (io.hasRange()) return io.runToolbarEdit((...range) => io.getReviewMode() === 'suggesting'
    ? io.getDoc()!.suggestCharacterFormat(...range,JSON.stringify(character),new Date().toISOString())
    : io.getDoc()!.setCharacterFormat(...range,JSON.stringify(character)), {allowInSuggesting:true});
  const pending=io.getPendingFormat() ?? {};
  io.setPendingFormat({...pending,character:{...pending.character,...character}});
  io.updateToolbar();
}

interface CharacterFormatState {
  values: Record<string, unknown> & { ligatures?: string | null; border?: CharacterBorder | null };
  mixed: string[];
}

/** The dialog's checkboxes and fields that carry a `data-character` key, in the markup's order. */
export const CHARACTER_CHECKS = Object.freeze(['allCaps','smallCaps','doubleStrike','outline','shadow','emboss','imprint']);
export const CHARACTER_FIELDS = Object.freeze(['emphasis','characterSpacingTwips','characterScalePercent','positionHalfPoints','kerningHalfPoints']);
/** The ligature checkboxes, by the bit each one carries (`data-ligature`). */
export const LIGATURE_BITS = Object.freeze([['standard',1],['contextual',2],['historical',4],['discretional',8]] as const);

/** What the Font dialog shows: the open tab, every field's value, which fields read "Mixed" (`mixed` is null until
 *  the dialog first opens, when the fields have no placeholder yet), the ligatures and the border's three fields. */
export const fontAdvancedSlice = defineSlice('fontAdvanced', () => ({
  advanced: false,
  checks: {} as Readonly<Record<string, boolean>>,
  fields: {} as Readonly<Record<string, string>>,
  mixed: null as Readonly<Record<string, boolean>> | null,
  ligatures: {} as Readonly<Record<string, boolean>>,
  ligaturesMixed: {} as Readonly<Record<string, boolean>>,
  border: '',
  borderMixed: false,
  borderColor: '#000000',
  borderWidth: '1',
}));

/** The dialog's handlers, installed by `createFontAdvanced` for the component to call. */
export const fontAdvancedHooks = defineLocal('fontAdvancedHooks', () => ({
  tab: (_advanced: boolean) => {},
  tabKey: (_advanced: boolean, _event: KeyboardEvent) => {},
  check: (_key: string, _checked: boolean) => {},
  field: (_key: string, _value: string) => {},
  ligature: (_bit: number, _checked: boolean) => {},
  borderField: (_id: string, _value: string) => {},
  resetLigatures: () => {},
  cancel: () => {},
  submit: (_event: Event) => {},
}));

/** The element names for the dialog's fields, by their ids. */
export const fontAdvancedElement = (id: string) => `fontAdvanced:${id}`;

export function createFontAdvanced(io: FontAdvancedIo) {
  const scope = currentScope();
  const getPending = (): Record<string, unknown> => io.getPendingFormat()?.character ?? {};
  const canEdit = () => io.getReviewMode() !== 'viewing';
  const apply = (patch: CharacterPatch) => applyCharacterPatch(io,patch);
  const el = <T extends HTMLElement = HTMLElement>(_id: string): T | null => null;
  const state = () => fontAdvancedSlice.get(scope);
  const dirty = new Set<string>();
  let originalBorder: CharacterBorder | null | undefined = null, inheritLigatures = false, initialControl: string | null = null;
  const modal = defineModal('fontAdvanced', {initialFocus: () => initialControl ? el(initialControl) : state().advanced ? el('fontAdvancedTab') : el('fontTab'), fallbackFocus: io.fallbackFocus}, scope);
  function tab(advanced: boolean) {
    fontAdvancedSlice.set(scope, {advanced});
  }
  const hooks = fontAdvancedHooks(scope);
  hooks.tab = (advanced) => tab(advanced);
  hooks.tabKey = (advanced, event) => { if (['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) { event.preventDefault(); const next = event.key === 'Home' ? false : event.key === 'End' ? true : !advanced; commit(() => tab(next)); el(next ? 'fontAdvancedTab':'fontTab')?.focus(); } };
  hooks.check = (key, checked) => { dirty.add(key); fontAdvancedSlice.set(scope, s => ({checks:{...s.checks,[key]:checked}, mixed: s.mixed && {...s.mixed,[key]:false}})); };
  hooks.field = (key, value) => { dirty.add(key); fontAdvancedSlice.set(scope, s => ({fields:{...s.fields,[key]:value}})); };
  hooks.ligature = (bit, checked) => { inheritLigatures = false; dirty.add('ligatures'); fontAdvancedSlice.set(scope, s => ({ligatures:{...s.ligatures,[bit]:checked}, ligaturesMixed:{...s.ligaturesMixed,[bit]:false}})); };
  hooks.borderField = (id, value) => {
    dirty.add('border'); dirty.add(id); el<HTMLSelectElement>('font-border')?.setCustomValidity('');
    fontAdvancedSlice.set(scope, id === 'font-border' ? {border:value} : id === 'font-borderColor' ? {borderColor:value} : {borderWidth:value});
  };
  hooks.resetLigatures = () => { inheritLigatures = true; dirty.add('ligatures'); fontAdvancedSlice.set(scope, {ligatures:{}, ligaturesMixed:{}}); };
  hooks.cancel = () => modal.close();
  function open(advanced = false, control: string | null = null) {
    if (!io.getSelection()) return;
    dirty.clear(); initialControl = control;
    const selected = JSON.parse(io.getDoc()!.selectionCharacterFormat(...io.getEndpoints()!)) as CharacterFormatState;
    const values: CharacterFormatState['values'] = {...selected.values, ...getPending()};
    const checks: Record<string, boolean> = {}, fields: Record<string, string> = {}, mixedFields: Record<string, boolean> = {};
    for (const key of [...CHARACTER_CHECKS,...CHARACTER_FIELDS]) {
      const mixed = selected.mixed.includes(key) && !(key in getPending());
      mixedFields[key] = mixed;
      if ((CHARACTER_CHECKS as readonly string[]).includes(key)) checks[key] = values[key] === true;
      else fields[key] = mixed && key === 'emphasis' ? '__mixed' : mixed || values[key] == null ? '' : String(UNITS[key] ? (values[key] as number) / UNITS[key] : values[key]);
    }
    inheritLigatures = values.ligatures == null;
    const bits = (LIGATURE_MODES as readonly (string | null | undefined)[]).indexOf(values.ligatures);
    const ligatures: Record<string, boolean> = {};
    for (const [,bit] of LIGATURE_BITS) ligatures[bit] = bits >= 0 && !!(bits & bit);
    const border = values.border; originalBorder = border;
    const styles = ['__mixed','','none','imported','single','double','dotted','dashed'];
    // An unsupported imported border remains untouched unless the user edits it.
    const borderMixed = selected.mixed.includes('border');
    el<HTMLSelectElement>('font-border')?.setCustomValidity('');
    commit(() => fontAdvancedSlice.set(scope, {
      checks, fields, mixed: mixedFields, ligatures, ligaturesMixed: Object.fromEntries(LIGATURE_BITS.map(([,bit]) => [bit, selected.mixed.includes('ligatures')])), borderMixed,
      border: borderMixed ? '__mixed' : border ? styles.includes(border.style as string) ? border.style as string : 'imported' : '',
      borderColor: border?.color ? `#${[border.color.r,border.color.g,border.color.b].map(v => v.toString(16).padStart(2,'0')).join('')}` : '#000000',
      borderWidth: String((border?.sizeEighthPoints ?? 8) / 8),
      advanced,
    }));
    modal.open();
  }
  hooks.submit = async event => {
    event.preventDefault();
    for (const key of [...CHARACTER_CHECKS,...CHARACTER_FIELDS]) if (dirty.has(key) && el<HTMLInputElement>(`font-${key}`)?.reportValidity() === false) return;
    const current = state();
    const patch: CharacterPatch = {};
    for (const key of [...CHARACTER_CHECKS,...CHARACTER_FIELDS]) {
      if (!dirty.has(key)) continue;
      const value = current.fields[key] ?? '';
      patch[key] = (CHARACTER_CHECKS as readonly string[]).includes(key) ? !!current.checks[key] : UNITS[key] ? characterNumber(key,value) : value || null;
    }
    if (dirty.has('ligatures')) patch.ligatures = inheritLigatures ? null : LIGATURE_MODES[LIGATURE_BITS.reduce((bits,[,bit]) => bits | (current.ligatures[bit] ? bit : 0),0)];
    if (dirty.has('border')) {
      for (const id of ['font-borderWidth']) if (dirty.has(id) && el<HTMLInputElement>(id)?.reportValidity() === false) return;
      const style = current.border;
      if (!style) patch.border = null;
      else if (style === 'none') patch.border = {style:'none'};
      else {
        const args = borderArguments('all',current.borderColor,style,dirty.has('font-borderWidth') || !originalBorder ? current.borderWidth : '1',0);
        if (!args) { const select = el<HTMLSelectElement>('font-border'); select?.setCustomValidity(t('paragraphAdvanced.importedNote')); select?.reportValidity(); return; }
        const next: CharacterBorder = {...originalBorder,style};
        patch.border = next;
        if (!originalBorder || dirty.has('font-borderWidth')) next.sizeEighthPoints = args[5] as number;
        if (!originalBorder || dirty.has('font-borderColor')) { next.color = {r:args[2] as number,g:args[3] as number,b:args[4] as number}; delete next.themeColor; }
        if (!originalBorder) next.spacePoints = 0;
      }
    }
    if (Object.keys(patch).length) await apply(patch);
    modal.close();
  };
  function commands(): FontAdvancedCommand[] {
    const available = !!io.getSelection() && canEdit();
    const toggle = CHARACTER_CHECKS.map((key): FontAdvancedCommand => ({
      id:`format.character.${key}`,label:t(key === 'outline' ? 'ui.outline.label':`fontAdvanced.${key}`),group:'Format',kw:`font character ${key}`,enabled:available,disabledReason:t(canEdit() ? 'paragraph.caretRequired':'viewingBanner.viewingDocumentReadOnly'),
      run:() => { const selected = JSON.parse(io.getDoc()!.selectionCharacterFormat(...io.getEndpoints()!)) as CharacterFormatState; return apply({[key]:!(getPending()[key] ?? selected.values[key] ?? false)}); },
    }));
    const dialogs: [string, string, boolean][] = [['dialog','fontAdvanced.command',false],['advanced','fontAdvanced.advanced',true],['border','fontAdvanced.border',false],['emphasis','fontAdvanced.emphasis',false],['spacing','fontAdvanced.spacing',true],['scale','fontAdvanced.scale',true],['position','fontAdvanced.position',true],['kerning','fontAdvanced.kerning',true],['ligatures','fontAdvanced.ligatures',true]];
    const controls: Record<string, string> = {border:'font-border',emphasis:'font-emphasis',spacing:'font-characterSpacingTwips',scale:'font-characterScalePercent',position:'font-positionHalfPoints',kerning:'font-kerningHalfPoints',ligatures:'font-ligature-standard'};
    return [...toggle,...dialogs.map(([id,key,advanced]): FontAdvancedCommand => ({id:`format.character.${id}`,label:t(key),group:'Format',kw:'font character formatting advanced',enabled:available,disabledReason:t(canEdit() ? 'paragraph.caretRequired':'viewingBanner.viewingDocumentReadOnly'),run:() => open(advanced, controls[id] ?? null)}))];
  }
  const button: HTMLButtonElement | null = null;
  function reflect() {
    // Keep the markup's English name when a catalogue cannot load. The title
    // changes while disabled, so reading its current value later is not safe.
    const disabled = !io.getSelection() || !canEdit();
    const title = !disabled ? (has('fontAdvanced.command') ? t('fontAdvanced.command') : 'Font…')
      : canEdit() ? t('paragraph.caretRequired')
      : has('viewingBanner.viewingDocumentReadOnly') ? t('viewingBanner.viewingDocumentReadOnly') : 'Viewing — the document is read-only.';
    reflectControl(button,{disabled,title},scope);
  }
  if (button) onButton(button,() => open());
  reflect();
  return {open,commands,reflect};
}
