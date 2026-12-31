// SPDX-License-Identifier: Apache-2.0

import { getDocsUi } from "./docsUiStore";
import { currentScope, defineSlice, type DocsScope } from "./scope";

export interface ModalOptions {
  initialFocus?: () => HTMLElement | null | void;
  fallbackFocus?: () => HTMLElement | null | undefined | void;
  onOpen?: () => void;
  onClose?: () => void;
  escape?: () => unknown;
  closeOnBackdrop?: boolean;
}

export interface ModalController {
  open(opener?: HTMLElement | null): void;
  close(optsOrReason?: unknown): void;
  readonly isOpen: boolean;
}

export const modalSlice = defineSlice("modal", () => ({
  openKey: null as string | null,
}));

export function modalIsOpen(scope?: DocsScope | null): boolean {
  const ui = getDocsUi(scope);
  return Boolean(ui?.modal || ui?.commandPaletteOpen);
}

export function registerModal(_el: HTMLElement | null, opts: ModalOptions = {}): ModalController {
  let opened = false;
  return {
    open() {
      opened = true;
      opts.onOpen?.();
    },
    close() {
      if (!opened) return;
      opened = false;
      opts.onClose?.();
    },
    get isOpen() {
      return opened;
    },
  };
}

export function defineModal(key: string, opts: ModalOptions = {}, scopeArg?: DocsScope): ModalController {
  const scope = scopeArg ?? currentScope();
  return {
    open() {
      modalSlice.set(scope, { openKey: key });
      opts.onOpen?.();
    },
    close() {
      if (modalSlice.get(scope).openKey === key) {
        modalSlice.set(scope, { openKey: null });
        opts.onClose?.();
      }
    },
    get isOpen() {
      return modalSlice.get(scope).openKey === key;
    },
  };
}
