// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
import { defineModal } from './modal';
import type { ModalController } from './modal';
import type { WasmDocument } from '../pkg/misty_docs_wasm';
import { currentScope, defineLocal, defineSlice } from './scope';

export interface RecoveryRoot {
  createElement: Document['createElement'];
  readonly body: HTMLElement;
  getElementById(id: string): HTMLElement | null;
}

export interface RecoveryDownloaderDeps {
  root: RecoveryRoot;
  document: () => WasmDocument | null | undefined;
  t: (key: string, params?: Record<string, unknown>) => string;
}

/** How many retained documents the Retained local documents dialog (`ui/RetainedDocumentsDialog.tsx`) offers. */
export const retainedDocumentsSlice = defineSlice('retainedDocuments', () => ({ count: 0 }));

/** The dialog's modal and presses, for `ui/RetainedDocumentsDialog.tsx`. */
export const retainedDocumentsHooks = defineLocal('retainedDocuments', () => ({
  controller: null as ModalController | null,
  save: null as ((index: number) => void) | null,
}));

/** Each retained document gets its own user download gesture; browsers may block bulk downloads. */
export function createRecoveryDownloader({ root, document }: RecoveryDownloaderDeps): () => void {
  const scope = currentScope();
  const hooks = retainedDocumentsHooks(scope);
  let current: WasmDocument | null = null;
  function save(doc: WasmDocument, index: number) {
    if (document() !== doc) { hooks.controller?.close(); return; }
    const link = root.createElement('a');
    link.href = URL.createObjectURL(new Blob([doc.collabRecoveryDocument(index) as BlobPart],{type:'application/json'}));
    link.download = `misty-docs-retained-edits-${index + 1}.json`; link.click();
    setTimeout(() => URL.revokeObjectURL(link.href),1000);
  }
  return () => {
    const doc = document(), count = doc?.collabRecoveryCount() || 0;
    if (count === 0) return;
    if (count === 1) { save(doc!,0); return; }
    if (!hooks.controller) hooks.controller = defineModal('retainedDocuments',{fallbackFocus:() => root.getElementById('pages')},scope);
    current = doc!;
    hooks.save = (index) => { if (current) save(current,index); };
    retainedDocumentsSlice.set(scope,{count});
    hooks.controller.open();
  };
}
