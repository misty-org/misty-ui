// SPDX-License-Identifier: Apache-2.0

// Compact chrome sync bridge for Misty Sheets (replaces legacy Ribbon DOM controller).

import { bumpSheetsSync } from "./sheetsUiStore";

export interface RibbonEditorApi {
  currentTheme?(): string;
  on?(event: string, listener: () => void): (() => void) | void;
}

export interface RibbonStartOptions {
  root?: Document | ShadowRoot | HTMLElement;
  host?: HTMLElement;
  editor?: RibbonEditorApi;
}

let unsubs: (() => void)[] = [];

export async function start(opts: RibbonStartOptions = {}): Promise<null> {
  stop();
  const ed = opts.editor;
  if (ed?.on) {
    for (const ev of ["selection", "change", "sheet", "view"]) {
      const u = ed.on(ev, () => bumpSheetsSync());
      if (typeof u === "function") unsubs.push(u);
    }
  }
  bumpSheetsSync();
  return null;
}

export function stop(): void {
  for (const u of unsubs.splice(0)) {
    try { u(); } catch { /* ignore */ }
  }
}
