// SPDX-License-Identifier: Apache-2.0

import initWasm, * as wasmGlue from "../pkg/misty_sheets_wasm";
import {
  MacroError,
  createApi,
  type MacroApiContext,
  type MacroMutationName,
  type MacroSelection,
  type MacroUiOp,
} from "./macro.api";
import { networkStubs } from "./macro.net-stub";
import { lockdown } from "./macro.sandbox";

interface MacroRunMessage {
  type?: string;
  source?: unknown;
  snapshot?: ArrayBuffer | ArrayLike<number>;
  module?: WebAssembly.Module;
  selection?: MacroSelection | null;
  clock?: { now: number; seed: number } | null;
  maxOps?: unknown;
}

interface RecordedOperation {
  fn: MacroMutationName;
  args: unknown[];
}

type CompiledMacro = (Api: unknown, fetch: unknown) => unknown;

const post: (message: unknown) => void = (self.postMessage as (message: unknown) => void).bind(self);
const listen = self.addEventListener.bind(self);
const stubFor = networkStubs(post, listen);
let unhandled: unknown = null;
listen("unhandledrejection", (ev) => {
  unhandled ??= ev.reason ?? new MacroError("Error", "a promise was rejected");
  ev.preventDefault();
});

function compile(source: string): CompiledMacro {
  if (/\bimport\b/.test(source)) {
    throw new MacroError("SandboxViolation", "import is not available to macros (remove the word `import`)");
  }
  // eslint-disable-next-line no-new-func
  return new Function("Api", "fetch", source) as CompiledMacro;
}

function lineOf(err: unknown): number | null {
  const stack = err && typeof err === "object" && "stack" in err ? (err as { stack: unknown }).stack : undefined;
  const m = /<anonymous>:(\d+):(\d+)/.exec(String(stack));
  return m ? Math.max(1, Number(m[1]) - 2) : null;
}

let started = false;
listen("message", async (ev) => {
  const data = (ev.data || {}) as MacroRunMessage;
  if (started || data.type === "net-reply") return;
  started = true;
  const { source, snapshot, module, selection, clock, maxOps } = data;
  const operations: RecordedOperation[] = [];
  const ui: MacroUiOp[] = [];
  try {
    await initWasm({
      module_or_path: module ?? new URL("../pkg/misty_sheets_wasm_bg.wasm", import.meta.url),
    });
    const glue = wasmGlue;
    glue.session_load_snapshot(new Uint8Array(snapshot ?? []));
    if (clock) glue.session_set_volatile(clock.now, clock.seed);
    const limit = Number(maxOps) > 0 ? Number(maxOps) : 100_000;
    const ctx: MacroApiContext = {
      engine: glue,
      selection,
      record(fn, args) {
        if (operations.length >= limit) {
          throw new MacroError("LimitExceeded", `more than ${limit} operations in one run`);
        }
        operations.push({ fn, args });
      },
      ui(op) { ui.push(op); },
    };
    const Api = createApi(ctx);
    const fn = compile(String(source ?? ""));
    lockdown();
    post({ type: "started" });
    const out = fn.call(undefined, Api, stubFor("macro"));
    if (out && (typeof out === "object" || typeof out === "function") && "then" in out && typeof (out as { then: unknown }).then === "function") {
      await (out as PromiseLike<unknown>);
    }
    for (;;) {
      await stubFor.idle();
      await new Promise((r) => setTimeout(r, 0));
      if (stubFor.pending() === 0) break;
    }
    await new Promise((r) => setTimeout(r, 0));
    if (unhandled) throw unhandled;
    post({ type: "done", ok: true, operations, ui, selection: ctx.selection });
  } catch (err) {
    const errObj = err && typeof err === "object" ? (err as { name?: unknown; message?: unknown }) : null;
    const name = (errObj && typeof errObj.name === "string" && errObj.name) || "Error";
    const message = errObj && errObj.message ? String(errObj.message) : String(err);
    post({ type: "done", ok: false, error: { name, message, line: lineOf(err) }, operations: [], ui: [] });
  }
});
