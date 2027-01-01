// SPDX-License-Identifier: Apache-2.0

import { REPLAYABLE } from "./macro.api";
import {
  draw,
  effectiveRange,
  invalidateGrowth,
  refreshFormulaBar,
  renderTabs,
  select,
  extend,
  state,
  switchSheet,
  wasm,
} from "./editor.core";
import { excelSerialNow, syncVolatileClock } from "./editor.selection";
import { CallClock, serveNetwork } from "./editor.network";

export type MacroOpArg = string | number | boolean;

export interface MacroOperation {
  fn: string;
  args: MacroOpArg[];
}

export interface MacroErrorInfo {
  name: string;
  message: string;
  line?: number;
}

export interface MacroRunOptions {
  timeLimitMs?: number;
  maxOps?: number;
  name?: string;
  guid?: string;
}

export interface MacroRunResult {
  ok: boolean;
  error: MacroErrorInfo | null;
  operations: MacroOperation[];
}

interface WorkerRunOptions {
  timeLimitMs: number;
  maxOps: number;
  name?: string;
  guid?: string;
}

interface WorkerRunResult {
  ok: boolean;
  error: MacroErrorInfo | null;
  operations: unknown;
  ui?: unknown;
}

interface MacroUiStep {
  op?: unknown;
  sheet?: unknown;
  r0?: unknown;
  c0?: unknown;
  r1?: unknown;
  c1?: unknown;
}

export const MACRO_TIME_LIMIT_MS = 5_000;
export const MACRO_MAX_OPS = 100_000;
const START_LIMIT_MS = 30_000;

let compiled: Promise<WebAssembly.Module> | null = null;
export function engineModule(): Promise<WebAssembly.Module> {
  compiled ??= WebAssembly.compileStreaming(
    fetch(new URL("../pkg/misty_sheets_wasm_bg.wasm", import.meta.url)),
  ).catch((e: unknown) => {
    compiled = null;
    throw e;
  });
  return compiled;
}

let running = false;

function errorMessage(e: unknown): string {
  if (e instanceof Error) return e.message;
  if (e && typeof e === "object" && "message" in e && (e as { message?: unknown }).message != null) {
    return String((e as { message: unknown }).message);
  }
  return String(e);
}

function runInWorker(source: string, { timeLimitMs, maxOps, name, guid }: WorkerRunOptions): Promise<WorkerRunResult> {
  return new Promise<WorkerRunResult>((resolve) => {
    let worker: Worker | undefined;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let clock: CallClock | null = null;
    let stopNetwork: (() => void) | null = null;
    let settled = false;
    const finish = (result: WorkerRunResult): void => {
      if (settled) return;
      settled = true;
      if (timer !== null) clearTimeout(timer);
      clock?.stop();
      try { stopNetwork?.(); } catch {}
      try { worker?.terminate(); } catch {}
      resolve(result);
    };
    const fail = (errName: string, message: string): void =>
      finish({ ok: false, error: { name: errName, message: `${errName}: ${message}` }, operations: [], ui: [] });
    (async () => {
      let module: WebAssembly.Module | undefined;
      try { module = await engineModule(); } catch { module = undefined; }
      let snapshot: Uint8Array;
      try {
        snapshot = wasm.session_snapshot();
      } catch (e: unknown) {
        fail("MacroError", `could not read the workbook: ${errorMessage(e)}`);
        return;
      }
      const sel = effectiveRange();
      const selection = {
        sheet: state.sheet,
        r0: sel.r0, c0: sel.c0, r1: sel.r1, c1: sel.c1,
        row: state.sel.row, col: state.sel.col,
      };
      worker = new Worker(new URL("./macro.worker.ts", import.meta.url), { type: "module" });
      worker.onerror = (e: ErrorEvent) => {
        e.preventDefault?.();
        fail("MacroError", e.message || "the macro worker failed");
      };
      const label = String(name || "Macro");
      stopNetwork = serveNetwork(worker, {
        kind: "macro",
        guid: String(guid ?? ""),
        sources: [{ guid: String(guid ?? ""), name: label, source }],
        label: (asker) => (asker === "macro" ? (label.length > 120 ? `${label.slice(0, 117)}…` : label) : null),
        clock: () => clock,
      });
      worker.onmessage = (ev: MessageEvent<unknown>) => {
        const m = (ev.data && typeof ev.data === "object" ? ev.data : {}) as Record<string, unknown>;
        if (m.type === "started") {
          if (timer !== null) clearTimeout(timer);
          clock = new CallClock(() => fail("TimeLimitExceeded", `the macro ran longer than ${timeLimitMs} ms and was stopped`));
          clock.arm(timeLimitMs);
        } else if (m.type === "done") {
          finish({
            ok: Boolean(m.ok),
            error: (m.error ?? null) as MacroErrorInfo | null,
            operations: m.operations,
            ui: m.ui,
          });
        }
      };
      timer = setTimeout(() => fail("MacroError", "the macro worker did not start"), START_LIMIT_MS);
      const buf = snapshot.buffer.slice(snapshot.byteOffset, snapshot.byteOffset + snapshot.byteLength);
      worker.postMessage(
        {
          source,
          snapshot: buf,
          module,
          selection,
          clock: { now: excelSerialNow(), seed: Date.now() % 9007199254740991 },
          maxOps,
        },
        [buf],
      );
    })();
  });
}

function validOperations(ops: unknown, maxOps: number): ops is MacroOperation[] {
  if (!Array.isArray(ops) || ops.length > maxOps) return false;
  return ops.every((op: unknown) => {
    if (!op || typeof op !== "object") return false;
    const rec = op as { fn?: unknown; args?: unknown };
    return (
      typeof rec.fn === "string" &&
      REPLAYABLE.has(rec.fn) &&
      Array.isArray(rec.args) &&
      rec.args.every((a: unknown) => ["string", "number", "boolean"].includes(typeof a))
    );
  });
}

function applyOperations(ops: MacroOperation[]): MacroErrorInfo | null {
  const mark = wasm.session_undo_mark();
  syncVolatileClock();
  const wasmRecord = wasm as unknown as Record<string, unknown>;
  let failure: MacroErrorInfo | null = null;
  for (const op of ops) {
    try {
      const fn = wasmRecord[op.fn];
      if (typeof fn !== "function") throw new Error(`${op.fn} is not a function`);
      (fn as (...args: MacroOpArg[]) => unknown)(...op.args);
    } catch (e: unknown) {
      failure = { name: "ReplayError", message: `ReplayError: ${op.fn} was refused: ${errorMessage(e)}` };
      break;
    }
  }
  const moved = wasm.session_undo_mark() > mark;
  const grouped = moved ? wasm.session_group_undo_since(mark) : true;
  if (failure && moved) {
    if (grouped) {
      try { wasm.session_undo(); } catch {}
    }
  }
  if (!failure && !grouped) {
    failure = { name: "UndoGroupError", message: "UndoGroupError: the run applied but could not be made one undo step" };
  }
  return failure;
}

function applyUi(ui: unknown[]): void {
  for (const raw of ui) {
    if (!raw || typeof raw !== "object") continue;
    const step = raw as MacroUiStep;
    try {
      if (step.op === "activate" || step.op === "select") {
        if (typeof step.sheet === "number" && Number.isInteger(step.sheet) && step.sheet !== state.sheet) {
          switchSheet(step.sheet);
        }
      }
      if (step.op === "select" && typeof step.r0 === "number" && typeof step.c0 === "number") {
        select(step.r0, step.c0);
        if (typeof step.r1 === "number" && typeof step.c1 === "number" && (step.r1 !== step.r0 || step.c1 !== step.c0)) {
          extend(step.r1, step.c1);
        }
      }
    } catch { }
  }
}

export async function runMacro(source: unknown, opts: MacroRunOptions = {}): Promise<MacroRunResult> {
  const timeLimitMs = Number(opts.timeLimitMs) > 0 ? Number(opts.timeLimitMs) : MACRO_TIME_LIMIT_MS;
  const maxOps = Number(opts.maxOps) > 0 ? Number(opts.maxOps) : MACRO_MAX_OPS;
  if (running) return { ok: false, error: { name: "MacroBusy", message: "MacroBusy: a macro is already running" }, operations: [] };
  let readOnly = false;
  try { readOnly = !!wasm.session_read_only(); } catch {}
  if (readOnly) return { ok: false, error: { name: "ReadOnly", message: "ReadOnly: this workbook is open read-only" }, operations: [] };
  running = true;
  try {
    const res = await runInWorker(String(source ?? ""), { timeLimitMs, maxOps, name: opts.name, guid: opts.guid });
    if (!res.ok) return { ok: false, error: res.error, operations: [] };
    if (!validOperations(res.operations, maxOps)) {
      return { ok: false, error: { name: "MacroError", message: "MacroError: the macro returned an invalid operation list" }, operations: [] };
    }
    const failure = res.operations.length ? applyOperations(res.operations) : null;
    invalidateGrowth();
    renderTabs();
    if (failure) {
      draw();
      return { ok: false, error: failure, operations: [] };
    }
    applyUi(Array.isArray(res.ui) ? res.ui : []);
    draw();
    try { refreshFormulaBar(); } catch {}
    return { ok: true, error: null, operations: res.operations };
  } finally {
    running = false;
  }
}
