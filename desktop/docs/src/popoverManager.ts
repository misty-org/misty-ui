// SPDX-License-Identifier: Apache-2.0

// Lightweight popover handle shim — all Docs popovers are rendered declaratively in React.

import { defineSlice, type DocsScope } from "./scope";

export interface PopoverEntry {
  key?: string;
  button?: HTMLElement | null;
  panel?: HTMLElement | null;
  isOpen: () => boolean;
  open: () => void;
  close: () => void;
}

export const popoverSlice = defineSlice("popovers", () => ({
  openKey: null as string | null,
}));

export function configurePopovers(_opts?: unknown): void {}
export function installPopoverManager(): void {}
export function reflectOpenPopovers(_scope?: DocsScope): void {}
export function onButton(_button: HTMLElement | null | undefined, _fn: (event: Event) => unknown): void {}

export function registerPopover(..._args: unknown[]): PopoverEntry {
  return { isOpen: () => false, open: () => {}, close: () => {} };
}

export function definePopover(key: string, ..._args: unknown[]): PopoverEntry {
  return { key, isOpen: () => false, open: () => {}, close: () => {} };
}

export function openPopover(entry: PopoverEntry | null | undefined): void {
  entry?.open();
}

export function closePopover(entry: PopoverEntry | null | undefined): void {
  entry?.close();
}
