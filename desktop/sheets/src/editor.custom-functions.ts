// SPDX-License-Identifier: Apache-2.0

import { draw, status, statusError, wasm } from "./editor.core";
import { CallClock, serveNetwork } from "./editor.network";
import { setSheetsUi } from "./sheetsUiStore";

export interface CustomFunctionsStatus {
  instance: number | string;
  generation: number;
  registered: number;
  pending: number;
  inFlight: number;
}

export interface CustomFunctionSource {
  guid: string;
  name: string;
  source: string;
}

export interface CustomFunctionError {
  guid?: string;
  message: string;
  line?: number;
}

export interface CustomFunctionParam {
  name: string;
  optional?: boolean;
  description?: string;
  type?: string;
}

export interface CustomFunctionInfo {
  guid?: string;
  name: string;
  description?: string;
  params?: CustomFunctionParam[];
  returns?: unknown;
  [key: string]: unknown;
}

interface CustomFunctionCall {
  ticket: number;
  name: string;
  args?: unknown[];
  [key: string]: unknown;
}

export const CUSTOM_FUNCTION_TIME_LIMIT_MS = 2_000;
const LOAD_LIMIT_MS = 10_000;

const cf: {
  limitMs: number;
  seen: string | null;
  trusted: Set<number | string>;
  declined: Set<number | string>;
  worker: Worker | null;
  clock: CallClock | null;
  stopNetwork: (() => void) | null;
  sources: CustomFunctionSource[];
  registering: boolean;
  pumping: boolean;
  errors: CustomFunctionError[];
  epoch: number;
} = {
  limitMs: CUSTOM_FUNCTION_TIME_LIMIT_MS,
  seen: null,
  trusted: new Set(),
  declined: new Set(),
  worker: null,
  clock: null,
  stopNetwork: null,
  sources: [],
  registering: false,
  pumping: false,
  errors: [],
  epoch: 0,
};

function readStatus(): CustomFunctionsStatus | null {
  try { return JSON.parse(wasm.session_custom_status()) as CustomFunctionsStatus; } catch { return null; }
}

function librarySources(): CustomFunctionSource[] {
  try {
    const lib = JSON.parse(wasm.session_macros()) as { customFunctions?: unknown };
    return Array.isArray(lib.customFunctions) ? (lib.customFunctions as CustomFunctionSource[]) : [];
  } catch {
    return [];
  }
}

export function mayRunCustomFunctions(): boolean {
  let readOnly = false;
  try { readOnly = !!wasm.session_read_only(); } catch {}
  return !readOnly;
}

function stopWorker(): void {
  try { cf.stopNetwork?.(); } catch {}
  cf.stopNetwork = null;
  try { cf.worker?.terminate(); } catch {}
  cf.worker = null;
}

function askerLabel(sources: CustomFunctionSource[], names: Map<string, string[]>, guid: string): string | null {
  const src = sources.find((s) => String(s.guid) === guid);
  if (!src) return null;
  const fns = names.get(guid);
  const label = fns && fns.length ? fns.join(", ") : String(src.name || "Function");
  return label.length > 120 ? `${label.slice(0, 117)}…` : label;
}

function startWorker(sources: CustomFunctionSource[]): Promise<{ functions: CustomFunctionInfo[]; errors: CustomFunctionError[] }> {
  stopWorker();
  const worker = new Worker(new URL("./custom-functions.worker.ts", import.meta.url), { type: "module" });
  cf.worker = worker;
  cf.sources = sources;
  const names = new Map<string, string[]>();
  cf.stopNetwork = serveNetwork(worker, {
    kind: "functions",
    sources: sources.map(({ guid, name, source }) => ({ guid, name, source })),
    label: (guid) => askerLabel(sources, names, guid),
    clock: () => (cf.worker === worker ? cf.clock : null),
  });
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      if (cf.worker === worker) stopWorker();
      resolve({ functions: [], errors: [{ message: `TimeLimitExceeded: the custom functions took longer than ${LOAD_LIMIT_MS} ms to register and were stopped` }] });
    }, LOAD_LIMIT_MS);
    worker.onerror = (e: ErrorEvent) => {
      e.preventDefault?.();
      clearTimeout(timer);
      resolve({ functions: [], errors: [{ message: e.message || "the custom-function worker failed" }] });
    };
    worker.onmessage = (ev: MessageEvent<unknown>) => {
      const data = ev.data as { type?: unknown; functions?: CustomFunctionInfo[]; errors?: CustomFunctionError[] } | null;
      if (data?.type !== "loaded") return;
      clearTimeout(timer);
      for (const f of data.functions || []) {
        const g = String(f.guid);
        let list = names.get(g);
        if (!list) {
          list = [];
          names.set(g, list);
        }
        list.push(String(f.name));
      }
      resolve({ functions: data.functions || [], errors: data.errors || [] });
    };
    worker.postMessage({ type: "load", sources: sources.map(({ guid, name, source }) => ({ guid, name, source })) });
  });
}

function errorMessage(e: unknown): string {
  if (e instanceof Error) return e.message;
  if (e && typeof e === "object" && "message" in e && (e as { message?: unknown }).message != null) {
    return String((e as { message: unknown }).message);
  }
  return String(e);
}

async function register(): Promise<void> {
  cf.registering = true;
  cf.epoch++;
  try {
    const sources = librarySources();
    let functions: CustomFunctionInfo[] = [];
    let errors: CustomFunctionError[] = [];
    if (sources.length) {
      ({ functions, errors } = await startWorker(sources));
    } else {
      stopWorker();
      if (!((readStatus()?.registered ?? 0) > 0)) { cf.errors = []; return; }
    }
    let builtins = new Set<string>();
    try {
      const cat = JSON.parse(wasm.function_catalog()) as Array<{ n: string }>;
      builtins = new Set(cat.map((f) => f.n));
    } catch {}
    const seen = new Set<string>();
    const accepted: CustomFunctionInfo[] = [];
    for (const f of functions) {
      if (builtins.has(f.name)) {
        errors.push({ guid: f.guid, message: `${f.name} is a built-in function; choose another name` });
      } else if (seen.has(f.name)) {
        errors.push({ guid: f.guid, message: `${f.name} is registered twice; the first one is used` });
      } else {
        seen.add(f.name);
        accepted.push(f);
      }
    }
    cf.errors = errors;
    try {
      wasm.session_set_custom_functions(JSON.stringify(accepted));
    } catch (e: unknown) {
      cf.errors.push({ message: errorMessage(e) });
    }
    if (errors.length) statusError(`custom functions: ${errors[0].message}${errors.length > 1 ? ` (and ${errors.length - 1} more)` : ""}`);
  } finally {
    cf.registering = false;
  }
  draw();
}

function runCall(call: CustomFunctionCall): Promise<unknown> {
  return new Promise((resolve) => {
    const worker = cf.worker;
    if (!worker) { resolve({ error: "#BUSY!" }); return; }
    let timer: ReturnType<typeof setTimeout> | null = null;
    let clock: CallClock | null = null;
    const done = (value: unknown): void => {
      if (timer !== null) clearTimeout(timer);
      clock?.stop();
      if (cf.clock === clock) cf.clock = null;
      worker.removeEventListener("message", onMessage);
      resolve(value);
    };
    const onMessage = (ev: MessageEvent<unknown>): void => {
      const m = (ev.data && typeof ev.data === "object" ? ev.data : {}) as Record<string, unknown>;
      if (m.ticket !== call.ticket) return;
      if (m.type === "started") {
        if (timer !== null) clearTimeout(timer);
        clock = new CallClock(() => {
          if (cf.worker === worker) stopWorker();
          status.textContent = `custom function ${call.name} ran longer than ${cf.limitMs} ms and was stopped`;
          done({ error: "#VALUE!" });
        });
        cf.clock = clock;
        clock.arm(cf.limitMs);
      } else if (m.type === "result") {
        if (typeof m.message === "string" && m.message) status.textContent = `custom function ${call.name}: ${m.message}`;
        done(m.value);
      }
    };
    worker.addEventListener("message", onMessage);
    timer = setTimeout(() => done({ error: "#VALUE!" }), LOAD_LIMIT_MS);
    worker.postMessage({ type: "call", ...call });
  });
}

async function pump(): Promise<void> {
  if (cf.pumping) return;
  cf.pumping = true;
  const epoch = cf.epoch;
  try {
    for (;;) {
      let calls: CustomFunctionCall[] = [];
      try { calls = JSON.parse(wasm.session_custom_calls()) as CustomFunctionCall[]; } catch { calls = []; }
      if (!calls.length) break;
      for (const call of calls) {
        if (cf.epoch !== epoch) return;
        if (!cf.worker) await startWorker(cf.sources);
        const value = await runCall(call);
        if (cf.epoch !== epoch) return;
        try { wasm.session_set_custom_results(JSON.stringify([{ ticket: call.ticket, value }])); } catch {}
        scheduleDraw();
      }
    }
  } finally {
    cf.pumping = false;
  }
  if (cf.epoch !== epoch) queueMicrotask(customFunctionsTick);
}

let drawQueued = false;
function scheduleDraw(): void {
  if (drawQueued) return;
  drawQueued = true;
  requestAnimationFrame(() => { drawQueued = false; draw(); });
}

export function customFunctionsTick(): void {
  const st = readStatus();
  if (!st || cf.registering) return;
  const key = `${st.instance}:${st.generation}`;
  if (key !== cf.seen) {
    const firstSight = !cf.seen || !cf.seen.startsWith(`${st.instance}:`);
    cf.seen = key;
    if (firstSight) {
      cf.epoch++;
      stopWorker();
      cf.errors = [];
      if (!librarySources().length) cf.trusted.add(st.instance);
    }
    if (!mayRunCustomFunctions()) return;
    if (cf.trusted.has(st.instance)) {
      queueMicrotask(register);
      return;
    }
    if (librarySources().length && !cf.declined.has(st.instance)) offer(st.instance);
    return;
  }
  if (st.pending > 0 && st.registered > 0 && !cf.pumping && cf.trusted.has(st.instance) && mayRunCustomFunctions()) {
    queueMicrotask(pump);
  }
}

export function trustCustomFunctions(): void {
  const st = readStatus();
  if (!st) return;
  cf.trusted.add(st.instance);
  cf.declined.delete(st.instance);
  hideOffer();
  cf.seen = null;
  customFunctionsTick();
}

export function customFunctionErrors(): CustomFunctionError[] {
  return cf.errors.slice();
}

export function customFunctionInfo(): CustomFunctionInfo[] {
  try { return JSON.parse(wasm.session_custom_functions()) as CustomFunctionInfo[]; } catch { return []; }
}

function hideOffer(): void {
  setSheetsUi({ cfBar: null });
}

function offer(instance: number | string): void {
  setSheetsUi({
    cfBar: {
      message: "This workbook defines custom functions. Cells using them show saved values until you enable them.",
      actionLabel: "Enable",
      secondaryLabel: "Not now",
      onAction: () => {
        hideOffer();
        cf.trusted.add(instance);
        if (readStatus()?.instance === instance) {
          cf.seen = null;
          customFunctionsTick();
        }
      },
      onSecondary: () => {
        hideOffer();
        cf.declined.add(instance);
      },
    },
  });
}

export async function customFunctionsSettledForTest(timeoutMs = 20_000): Promise<boolean> {
  const until = Date.now() + timeoutMs;
  for (;;) {
    customFunctionsTick();
    const st = readStatus();
    const idle = !cf.registering && !cf.pumping && !!st && st.pending === 0 && st.inFlight === 0;
    if (idle) return true;
    if (Date.now() > until) return false;
    await new Promise((r) => setTimeout(r, 25));
  }
}
