// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { t } from './i18n';
import { reflectControl } from "./control_state";
import { currentScope, defineLocal, elementOf } from "./scope";

export interface ListAdvancedDeps {
  getDoc(): WasmDocument | null;
  getNode(): string | null;
  runNodeEdit(edit: () => EditResult): boolean;
  onButton(button: HTMLElement, handler: () => unknown): void;
  openPanel(focus: () => HTMLElement | null): unknown;
  ensureGlyphCoverage(label: string): Promise<void>;
}

interface ListSettingsState {
  start?: number;
  alignedAt?: number;
  textIndent?: number;
  suffix?: string;
  format?: string;
  text?: string;
  [key: string]: unknown;
}

/** The four buttons of the List settings section (`ui/ListAdvancedSection.tsx`), by what they apply. */
export type ListAdvancedAction = 'scheme' | 'settings' | 'symbol' | 'picture';

/** The section's presses, for `ui/ListAdvancedSection.tsx`. */
export const listAdvancedHooks = defineLocal("listAdvanced", () => ({
  press: null as ((action: ListAdvancedAction) => void) | null,
}));

/** List definition controls use the existing structural command gate. Reading
 * the caret's definition once per inspector refresh is O(1) in UI controls. */
export function createListAdvanced({ getDoc, getNode, runNodeEdit, openPanel, ensureGlyphCoverage }: ListAdvancedDeps) {
  const scope = currentScope();
  const el = <T extends HTMLElement = HTMLInputElement>(id: string) => elementOf<T>(scope, id) as T;
  const start = el('listAdvancedStart'), aligned = el('listAdvancedAligned'), indent = el('listAdvancedIndent'), suffix = el<HTMLSelectElement>('listAdvancedSuffix');
  function apply(fn: (doc: WasmDocument, node: string) => EditResult): boolean {
    const doc = getDoc(), node = getNode();
    if (!doc || !node) return false;
    const landed = runNodeEdit(() => fn(doc, node));
    reflect();
    return landed;
  }
  const press: Record<ListAdvancedAction, () => unknown> = {
    scheme: () => apply((doc, node) => doc.setMultilevelList(node, el<HTMLSelectElement>('listAdvancedScheme').value)),
    settings: () => {
      const invalid = [start, aligned, indent].find(input => !input.checkValidity() || !input.value.trim());
      if (invalid) { invalid.reportValidity(); invalid.focus(); return; }
      apply((doc, node) => doc.setListSettings(node, JSON.stringify({ ...(JSON.parse(doc.listSettings(node)) as ListSettingsState), start: Number(start.value), alignedAt: Math.round(Number(aligned.value) * 1440), textIndent: Math.round(Number(indent.value) * 1440), suffix: suffix.value })));
    },
    symbol: () => {
      const input = el('listAdvancedSymbol');
      const symbol = input.value;
      input.setCustomValidity([...symbol].length === 1 && !/\s/u.test(symbol) ? '' : t('listAdvanced.oneSymbol'));
      if (!input.reportValidity()) return;
      if (apply((doc, node) => doc.setListFormat(node, `bullet:${symbol}`))) void ensureGlyphCoverage('list marker');
    },
    picture: async () => {
      const input = el('listAdvancedPicture'), file = input.files?.[0];
      input.setCustomValidity(!file ? t('listAdvanced.selectPicture') : file.size > 16 * 1024 * 1024 || !['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type) ? t('listAdvanced.pictureBounds') : '');
      if (!input.reportValidity() || !file) return;
      const width = el('listAdvancedPictureWidth'), height = el('listAdvancedPictureHeight');
      const invalid = [width, height].find(field => !field.checkValidity() || !field.value.trim());
      if (invalid) { invalid.reportValidity(); invalid.focus(); return; }
      const bytes = new Uint8Array(await file.arrayBuffer());
      apply((doc, node) => doc.setListPictureBullet(node, bytes, Math.round(Number(width.value) * 1440), Math.round(Number(height.value) * 1440), file.type));
    },
  };
  listAdvancedHooks(scope).press = (action) => void press[action]();
  function reflect() {
    const doc = getDoc(), node = getNode();
    const state: ListSettingsState | null = doc && node ? JSON.parse(doc.listSettings(node)) as ListSettingsState : null;
    reflectControl(el('listAdvancedReason'), { hidden: !!state }, scope);
    for (const input of [start, aligned, indent, suffix, el<HTMLButtonElement>('listAdvancedApply'), el<HTMLButtonElement>('listAdvancedSchemeApply'), el<HTMLButtonElement>('listAdvancedSymbolApply'), el<HTMLButtonElement>('listAdvancedPictureApply')]) reflectControl(input, { disabled: !state }, scope);
    if (!state) return;
    for (const [input, value] of [[start, state.start ?? 1], [aligned, (state.alignedAt ?? 0) / 1440], [indent, (state.textIndent ?? 720) / 1440], [suffix, state.suffix ?? 'tab']] as const) if (document.activeElement !== input) reflectControl(input, { value: String(value) }, scope);
    if (state.format?.startsWith('bullet:') && document.activeElement !== el('listAdvancedSymbol')) reflectControl(el('listAdvancedSymbol'), { value: state.text ?? '•' }, scope);
  }
  function commands() {
    return [{ id: 'paragraph.list.settings', label: t('listAdvanced.title'), group: 'Paragraph', kw: 'multilevel list start numbering value custom bullet symbol marker aligned indent suffix settings', enabled: !!getNode(), disabledReason: t('paragraph.caretRequired'), run: () => openPanel(() => el('listAdvancedScheme')) }];
  }
  return { reflect, commands };
}
