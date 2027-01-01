// SPDX-License-Identifier: Apache-2.0

import { MacroError } from "./macro.api";

const BLOCKED = [
  "fetch", "XMLHttpRequest", "WebSocket", "EventSource", "importScripts", "WebTransport",
  "Worker", "SharedWorker", "BroadcastChannel", "indexedDB", "caches",
  "document", "window", "parent", "top", "opener", "location", "RTCPeerConnection",
  "postMessage", "onmessage", "close", "eval", "Function", "FileReaderSync", "Request",
  "Response",
];

function violation(name: string): () => never {
  return function blocked(): never {
    throw new MacroError("SandboxViolation", `${name} is not available to macros`);
  };
}

function safeNavigator(): Readonly<{ language: string; languages: readonly string[]; userAgent: string }> {
  let n: Partial<Navigator> = {};
  try { n = self.navigator || {}; } catch { n = {}; }
  const text = (v: unknown): string => (typeof v === "string" ? v.slice(0, 256) : "");
  const languages = Array.isArray(n.languages) ? n.languages.slice(0, 16).map(text) : [];
  return Object.freeze({
    language: text(n.language),
    languages: Object.freeze(languages),
    userAgent: text(n.userAgent),
  });
}

export function lockdown(): void {
  const nav = safeNavigator();
  const globalObj = self as unknown as Record<string, unknown>;
  const chain: object[] = [];
  for (let o: object | null = self; o && o !== Object.prototype; o = Object.getPrototypeOf(o)) chain.push(o);
  const navGet = () => nav;
  const navSet = violation("navigator");
  for (const o of chain) {
    if (!Object.prototype.hasOwnProperty.call(o, "navigator")) continue;
    Object.defineProperty(o, "navigator", { get: navGet, set: navSet, configurable: false });
  }
  if (!Object.prototype.hasOwnProperty.call(self, "navigator")) {
    Object.defineProperty(self, "navigator", { get: navGet, set: navSet, configurable: false });
  }
  for (const name of BLOCKED) {
    const get = violation(name);
    for (const o of chain) {
      if (!Object.prototype.hasOwnProperty.call(o, name)) continue;
      Object.defineProperty(o, name, { get, set: get, configurable: false });
    }
    if (!(name in self)) Object.defineProperty(self, name, { get, set: get, configurable: false });
  }
  for (const f of [function () {}, async function () {}, function* () {}, async function* () {}]) {
    const proto = Object.getPrototypeOf(f);
    Object.defineProperty(proto, "constructor", { get: violation("Function"), configurable: false });
  }
  for (const name of ["setTimeout", "setInterval"]) {
    const real = (globalObj[name] as (...args: unknown[]) => unknown).bind(self);
    Object.defineProperty(self, name, {
      value: (fn: unknown, ...rest: unknown[]) => {
        if (typeof fn !== "function") throw new MacroError("SandboxViolation", `${name} with a string is not available to macros`);
        return real(fn, ...rest);
      },
      configurable: false,
      writable: false,
    });
  }
  for (const name of ["fetch", "XMLHttpRequest", "WebSocket", "EventSource", "importScripts"]) {
    let open = false;
    try { open = typeof globalObj[name] === "function"; } catch { open = false; }
    if (open) throw new MacroError("SandboxError", `could not close ${name}`);
  }
}
