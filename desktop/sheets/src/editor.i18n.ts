// SPDX-License-Identifier: Apache-2.0

// Locale, message lookup, and user-facing wording of errors and tips.

import {
  locale,
  messages,
  updateCellMode,
  wasStopped,
} from "./editor.core";
import { bumpSheetsSync, setSheetsUi } from "./sheetsUiStore";

const TOKEN_SYMBOLS: Record<string, string> = {
  Star: "*", Plus: "+", Minus: "-", Slash: "/", Caret: "^", RParen: "‘)’", LParen: "‘(’", Comma: "‘,’", Percent: "‘%’",
};

export function fmtNum(n: number): string {
  return Number.isFinite(n) ? (Math.round(n * 1e6) / 1e6).toLocaleString() : String(n);
}

export function friendlyFormulaError(err: string): string {
  const m = err.replace(/^\[SHEETS-[A-Z0-9-]+\]\s*/, "");
  if (/end of input/i.test(m)) return "the formula looks incomplete — check for a missing value or a closing ‘)’.";
  const match = m.match(/unexpected token:\s*(.+)$/i);
  if (match) {
    const tok = match[1].trim();
    const sym = TOKEN_SYMBOLS[tok] || tok;
    return `unexpected ${sym} — check the formula syntax.`;
  }
  return m;
}

export function t(key: string, fallback: string): string {
  return messages.get(locale)?.[key] ?? fallback;
}

export function relabelMenubar(): void {
  bumpSheetsSync();
}

export function relabel(): void {
  bumpSheetsSync();
  updateCellMode();
}

export function setTip(_node: HTMLElement | null | undefined, _text: string): void {
  // React controls manage their own accessible labels and tooltips via Zustand state.
}

export function tipify(_node: HTMLElement): void {
  // No-op: React tooltips handle titles cleanly.
}

export function showTip(_node: HTMLElement): void {}

export function hideTip(): void {}

export function friendlyOpenError(err: unknown, name: string, isText: boolean): string {
  const msg = err && typeof err === "object" && "message" in err && err.message ? err.message : err;
  const text = String(msg);
  if (wasStopped(err)) {
    return `${name} was taking too long, so it was stopped — nothing was loaded`;
  }
  if (/is not a format this build can open/.test(text)) return text;
  if (/zip|central directory|not a valid/i.test(text)) {
    return `${name} is not a readable .xlsx — if it is an older .xls, re-save it as .xlsx first`;
  }
  if (/limit|too (large|many)|bound/i.test(text)) {
    return `${name} exceeds this build's size limits and was not opened`;
  }
  if (/utf-?8|invalid|encoding/i.test(text) && isText) {
    return `${name} is not text this build can decode — try saving it as UTF-8 CSV`;
  }
  return `could not open ${name}: ${text}`;
}

export function hideSignatureTip(): void {
  setSheetsUi({ sigTip: null });
}

export function errText(e: unknown): string {
  const msg = e && typeof e === "object" && "message" in e && e.message ? e.message : e;
  return String(msg).replace(/^Error:\s*/, "");
}

export type StatusAlertHandler = (text: string) => boolean;

var statusAlert: StatusAlertHandler | undefined; // eslint-disable-line no-var
export function setStatusAlert(fn: StatusAlertHandler | undefined): void {
  statusAlert = fn;
}

export function statusError(text: string): void {
  if (statusAlert && statusAlert(text)) return;
  setSheetsUi({ statusText: text, statusKind: "error" });
}
