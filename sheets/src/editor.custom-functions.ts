// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Custom worksheet functions (`MACRO-04`, docs/99): the editor's half.
//
// The engine never runs JavaScript. A recalculation that meets a call it has
// no answer for evaluates the cell to `#BUSY!` and lists the call; this module
// runs the call in the custom-function sandbox (`custom-functions.worker.js`)
// and hands the answer back, and the engine recalculates the cell and what
// reads it. Answers are not document data: nothing here is an edit, nothing is
// sent to collaborators, and each client computes its own.
//
// ## When code runs
//
// docs/99 §3: scripts never run on open. A workbook that arrives carrying
// custom-function sources — opened, or joined over collaboration — keeps the
// values its file cached (the engine shows a FILE_CACHED value for a formula it
// cannot compute) until the person chooses **Enable** on the message bar. A
// workbook that arrives without any, or whose functions the person writes in
// the Macros window, is trusted for the rest of the tab: later source changes,
// a peer's included, are registered as they arrive — they run in the same
// sandbox, which can reach nothing but its arguments. Never where the mode
// withholds `canRunMacros` (embedded, WOPI, the viewer) and never read-only.
//
// ## Bounds
//
// One call runs at a time, each timed from the moment the function is entered;
// one that runs past `CUSTOM_FUNCTION_TIME_LIMIT_MS` is stopped by terminating
// the worker — the only stop nothing inside it can prevent — and answers
// `#VALUE!`, Excel's answer for a custom function that failed (an unhandled
// exception is `#VALUE!` in Excel and in ONLYOFFICE; neither documents a
// timeout of its own). The worker is then restarted for the next call. The
// engine bounds how many calls wait at once, and the answers it keeps.

import { currentScope, elementOf } from "./scope";
import {
  draw,
  el,
  getCapabilities,
  status,
  statusError,
  wasm,
} from "./editor.core";
import { CallClock, serveNetwork } from "./editor.network";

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

/// Per call. Generous for computation; a loop that never ends is cut off well
/// before anybody wonders whether the editor has hung (it has not: the call
/// runs off the main thread).
export const CUSTOM_FUNCTION_TIME_LIMIT_MS = 2_000;
/// For running the sources to register their functions.
const LOAD_LIMIT_MS = 10_000;

const cf: {
  limitMs: number;
  /// What the last tick saw: `instance:generation`.
  seen: string | null;
  /// Runtimes (workbook instances) whose functions may run.
  trusted: Set<number | string>;
  /// Runtimes the person said "Not now" to.
  declined: Set<number | string>;
  worker: Worker | null;
  /// The running call's clock, which a network request stops (`MACRO-13`).
  clock: CallClock | null;
  /// Stops answering the worker's network requests.
  stopNetwork: (() => void) | null;
  /// The sources the worker was loaded with, for a restart.
  sources: CustomFunctionSource[];
  registering: boolean;
  pumping: boolean;
  /// The registration's problems, for the Macros window.
  errors: CustomFunctionError[];
  /// Bumped by every (re)registration; a pump from an older one stops.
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

/// Whether this editor may run a workbook's code at all.
export function mayRunCustomFunctions(): boolean {
  const caps = getCapabilities();
  if (caps.readOnly || caps.canRunMacros === false) return false;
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

/// What the Security Notice calls the source `guid` asked from (`MACRO-13`):
/// the functions it registered, else its name. `null` for a guid this page
/// did not load — the worker's word is not taken for who asked.
function askerLabel(sources: CustomFunctionSource[], names: Map<string, string[]>, guid: string): string | null {
  const src = sources.find((s) => String(s.guid) === guid);
  if (!src) return null;
  const fns = names.get(guid);
  const label = fns && fns.length ? fns.join(", ") : String(src.name || "Function");
  return label.length > 120 ? `${label.slice(0, 117)}…` : label;
}

/// A fresh sandbox loaded with `sources`. Resolves `{functions, errors}`.
function startWorker(sources: CustomFunctionSource[]): Promise<{ functions: CustomFunctionInfo[]; errors: CustomFunctionError[] }> {
  stopWorker();
  const worker = new Worker(new URL("./custom-functions.worker.ts", import.meta.url), { type: "module" });
  cf.worker = worker;
  cf.sources = sources;
  /// guid → the function names it registered, filled when loading answers.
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

/// Run the sources and register what they declare. A name a built-in already
/// has is refused here and reported: the built-in would win in every formula
/// anyway, and a function nobody can call should not look registered.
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
      // Nothing to register and nothing registered: registering "nothing"
      // would recalculate the whole workbook for no change.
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

/// One call in the sandbox. Resolves the answer the engine reads.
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
        // The clock stops while the function waits on the page for a
        // request (`MACRO-13`): the person answering the Security Notice,
        // or the site answering, is not the function running.
        clock = new CallClock(() => {
          // Stopped from outside; the next call gets a new sandbox.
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
    // Until the function is entered, the clock is the worker's start-up.
    timer = setTimeout(() => done({ error: "#VALUE!" }), LOAD_LIMIT_MS);
    worker.postMessage({ type: "call", ...call });
  });
}

/// Answer every call the engine is waiting on, one at a time, until it asks
/// for no more.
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
  // A registration during the pump leaves calls for its own pump.
  if (cf.epoch !== epoch) queueMicrotask(customFunctionsTick);
}

let drawQueued = false;
function scheduleDraw(): void {
  if (drawQueued) return;
  drawQueued = true;
  requestAnimationFrame(() => { drawQueued = false; draw(); });
}

/// Called after every frame the editor draws. Cheap when nothing changed: one
/// small status read.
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
      // A workbook that arrives with no functions has nothing to distrust:
      // whatever is written into it later is written here, or by a peer
      // into the same sandbox.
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

/// The person wrote or edited custom functions here: trust this workbook's.
export function trustCustomFunctions(): void {
  const st = readStatus();
  if (!st) return;
  cf.trusted.add(st.instance);
  cf.declined.delete(st.instance);
  hideOffer();
  cf.seen = null;
  customFunctionsTick();
}

/// The registration's problems, for the Macros window: `[{guid, message, line}]`.
export function customFunctionErrors(): CustomFunctionError[] {
  return cf.errors.slice();
}

/// The registered functions: `[{name, description, params, returns, …}]`.
export function customFunctionInfo(): CustomFunctionInfo[] {
  try { return JSON.parse(wasm.session_custom_functions()) as CustomFunctionInfo[]; } catch { return []; }
}

// ---- The offer --------------------------------------------------------------

function offerBar(): HTMLElement | null { return elementOf(currentScope(), "misty-sheets-cf-bar"); }

function hideOffer(): void {
  const b = offerBar();
  if (b) { b.hidden = true; b.replaceChildren(); }
}

function offer(instance: number | string): void {
  const b = offerBar();
  if (!b) return;
  const row = el("div", "misty-sheets-recovery-row");
  row.appendChild(el("strong", null, "Custom functions"));
  row.appendChild(el("span", "misty-sheets-recovery-detail", " — This workbook defines its own functions. Cells using them show their saved values until you enable them."));
  const actions = el("span", "misty-sheets-recovery-actions");
  const yes = el("button", "misty-sheets-btn primary", "Enable") as HTMLButtonElement;
  yes.id = "misty-sheets-cf-bar-enable";
  const no = el("button", "misty-sheets-btn", "Not now") as HTMLButtonElement;
  no.id = "misty-sheets-cf-bar-later";
  actions.append(yes, no);
  row.appendChild(actions);
  b.replaceChildren(row);
  b.hidden = false;
  yes.addEventListener("click", () => {
    hideOffer();
    cf.trusted.add(instance);
    if (readStatus()?.instance === instance) {
      cf.seen = null;
      customFunctionsTick();
    }
  });
  no.addEventListener("click", () => {
    hideOffer();
    cf.declined.add(instance);
  });
}

// ---- Test hooks -------------------------------------------------------------

/// Shorten the per-call limit, as a test of the cut-off needs.
export function setCustomFunctionLimitForTest(ms: unknown): void {
  cf.limitMs = Number(ms) > 0 ? Number(ms) : CUSTOM_FUNCTION_TIME_LIMIT_MS;
}

/// Resolves once nothing is registering, pumping or waiting.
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
