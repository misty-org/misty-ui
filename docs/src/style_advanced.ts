// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
import { t } from './i18n';
import { styleDisplayName } from './style_names';
import { currentScope, defineLocal, defineSlice, elementOf, type DocsScope } from './scope';
import type { EditResult, WasmDocument } from '../pkg/casual_doc_wasm';

export interface StyleAdvancedCommand {
  id: string;
  label: string;
  group: string;
  kw: string;
  enabled: boolean;
  disabledReason: string;
  run: () => unknown;
}

export interface StyleAdvancedDeps {
  getDoc: () => WasmDocument | null | undefined;
  hasCaret: () => boolean;
  currentStyle: () => string;
  runToolbarEdit: (edit: () => EditResult) => unknown;
  onButton?: (button: HTMLButtonElement, handler: () => void) => unknown;
  openPanel: (focusTarget: () => HTMLElement) => unknown;
  refresh: () => void;
}

type StyleAdvancedMethod = 'setStyleNext' | 'deleteStyle' | 'restoreStyleDefault';

/** One choice of the two style selects, as it shows: the style's name and the words it reads as. */
export type StyleAdvancedOption = readonly [value: string, label: string];

/** What Manage paragraph styles shows: both selects' choices and values, and whether its controls work. */
export const styleAdvancedSlice = defineSlice('styleAdvanced', () => ({
  targets: [] as readonly StyleAdvancedOption[],
  nexts: [] as readonly StyleAdvancedOption[],
  target: '',
  next: '',
  disabled: false,
}));

/** Its handlers, which `createStyleAdvanced` installs for its component. */
export const styleAdvancedHooks = defineLocal('styleAdvancedHooks', () => ({
  target: (_value: string): void => {},
  next: (_value: string): void => {},
  applyNext: (): void => {},
  deleteStyle: (): void => {},
  restore: (): void => {},
}));

/** Registry edits reuse the toolbar transaction/policy route. Definition reads
 * are bounded by the style registry, performed when this inspector is shown. */
export function createStyleAdvanced({ getDoc, hasCaret, currentStyle, runToolbarEdit, openPanel, refresh }: StyleAdvancedDeps, scope: DocsScope = currentScope()) {
  const state = () => styleAdvancedSlice.get(scope);
  function options(names: string[], blank = false): StyleAdvancedOption[] {
    return (blank ? ['', ...names] : names).map((name) => [name, name ? styleDisplayName(name) : t('styleAdvanced.keep')] as const);
  }
  function reflectNext() { styleAdvancedSlice.set(scope, { next: getDoc()?.styleNext(state().target) ?? '' }); }
  function reflect() {
    const doc = getDoc(), names = doc?.listStyles() ?? [];
    const wanted = state().target || currentStyle();
    styleAdvancedSlice.set(scope, {
      targets: options(names),
      nexts: options(names, true),
      target: names.includes(wanted) ? wanted : names[0] ?? '',
      disabled: !names.length || !hasCaret(),
    });
    reflectNext();
  }
  async function apply(method: StyleAdvancedMethod, ...args: string[]) {
    const target = state().target;
    if (!getDoc() || !target) return;
    await runToolbarEdit(() => {
      const doc = getDoc() as WasmDocument;
      return method === 'setStyleNext' ? doc.setStyleNext(target, args[0]) : doc[method](target);
    });
    refresh(); reflect();
  }
  const hooks = styleAdvancedHooks(scope);
  hooks.target = (value) => { styleAdvancedSlice.set(scope, { target: value }); reflectNext(); };
  hooks.next = (value) => styleAdvancedSlice.set(scope, { next: value });
  hooks.applyNext = () => void apply('setStyleNext', state().next);
  hooks.deleteStyle = () => void apply('deleteStyle');
  hooks.restore = () => void apply('restoreStyleDefault');
  return { reflect, commands: (): StyleAdvancedCommand[] => [{ id: 'style.manage', label: t('styleAdvanced.title'), group: 'Style', kw: 'delete style following paragraph next restore saved definition', enabled: hasCaret(), disabledReason: t('paragraph.caretRequired'), run: () => openPanel(() => elementOf(scope, 'styleAdvancedTarget') as HTMLElement) }] };
}
