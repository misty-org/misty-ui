// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The custom-function sandbox (`MACRO-04`, docs/99 §5).
//
// One worker per workbook's set of sources, long-lived, because a function is
// called once per cell and a worker per call would pay a start-up per cell.
// It never sees the workbook: a custom function is a function of its
// arguments (and of `this.address`), so it gets those and nothing else — no
// engine, no snapshot, and of the Office API only `Api.AddCustomFunction`.
//
// The protocol, page → worker:
//
// * `{type:"load", sources:[{guid, name, source}]}` — once, first. Every
//   source is compiled, the sandbox is closed (the same lockdown a macro
//   runs under: no network, storage, DOM, `eval` or `import`), then each
//   source runs and its `Api.AddCustomFunction` calls register functions.
//   Answered with `{type:"loaded", functions, errors}`.
// * `{type:"call", ticket, name, args, address, argAddresses}` — answered
//   with `{type:"started", ticket}` as the function is entered and
//   `{type:"result", ticket, value}` when it returns or its promise settles.
//
// A function that never returns is not this worker's problem to solve and it
// cannot: the page times each call from `started` and terminates the worker,
// which nothing inside it can prevent.

import { MacroError } from "./macro.api";
import { networkStubs } from "./macro.net-stub";
import { lockdown } from "./macro.sandbox";
import {
  CellError,
  convertAnswer,
  convertArgument,
  describe,
  parseJsDoc,
  versionOf,
  type ConvertedAnswer,
  type CustomFunctionMeta,
  type JsDocBlock,
} from "./custom-functions";

interface CustomFunctionSourceEntry {
  guid: string;
  name?: string;
  source?: unknown;
}

interface RegisteredFunctionMeta extends CustomFunctionMeta {
  guid: string;
}

interface CustomFunctionLoadError {
  guid?: string;
  name?: string;
  message: string;
  line?: number | null;
}

interface CustomFunctionCallMessage {
  type: "call";
  ticket: number;
  name: string;
  args: unknown[];
  address?: string;
  argAddresses?: (string | null | undefined)[];
}

interface CustomFunctionLoadMessage {
  type: "load";
  sources?: unknown;
}

type WorkerInMessage = CustomFunctionLoadMessage | CustomFunctionCallMessage | { type?: string };

type CompiledSource = (Api: unknown, fetch: unknown) => unknown;
type UserCustomFn = (this: { address?: string; args: ({ address: string } | undefined)[] }, ...args: unknown[]) => unknown;
type CallReturn = ConvertedAnswer | { error: string; message?: string };

/// Taken before user code exists; the globals are closed by `lockdown`.
const post: (message: unknown) => void = (self.postMessage as (message: unknown) => void).bind(self);
const listen = self.addEventListener.bind(self);
/// What a function calls `fetch` (`MACRO-13`, docs/99 §5a): a request to the
/// page, never a network primitive. One per source, so the page can name the
/// source that asked.
const stubFor = networkStubs(post, listen);

/// NAME → { fn, meta }
const registered = new Map<string, { fn: UserCustomFn; meta: RegisteredFunctionMeta }>();
let loaded = false;

function compile(source: string): CompiledSource {
  if (/\bimport\b/.test(source)) {
    throw new MacroError("SandboxViolation", "import is not available to macros (remove the word `import`)");
  }
  // eslint-disable-next-line no-new-func
  return new Function("Api", "fetch", source) as CompiledSource;
}

function lineOf(err: unknown): number | null {
  const stack = err && typeof err === "object" && "stack" in err ? (err as { stack: unknown }).stack : undefined;
  const m = /<anonymous>:(\d+):(\d+)/.exec(String(stack));
  return m ? Math.max(1, Number(m[1]) - 2) : null;
}

function errorName(err: unknown): string {
  return err && typeof err === "object" && "name" in err && typeof (err as { name: unknown }).name === "string"
    ? (err as { name: string }).name
    : "Error";
}

function errorMessage(err: unknown): string {
  return err && typeof err === "object" && "message" in err && (err as { message: unknown }).message
    ? String((err as { message: unknown }).message)
    : String(err);
}

/// What a source sees as `Api`: `AddCustomFunction`, and a named refusal for
/// everything else — a custom function computes a value, it does not edit.
function apiFor(
  entry: CustomFunctionSourceEntry,
  docs: JsDocBlock[],
  out: RegisteredFunctionMeta[],
  _errors: CustomFunctionLoadError[],
): Record<string, unknown> {
  const version = versionOf(String(entry.source ?? ""));
  const add = function AddCustomFunction(fn: unknown): void {
    const doc = docs.shift();
    const meta = describe(fn, doc, version);
    if ("error" in meta) {
      // ONLYOFFICE throws here, which stops the rest of the source.
      throw new MacroError("CustomFunctionError", meta.error);
    }
    const fullMeta: RegisteredFunctionMeta = { ...meta, guid: entry.guid };
    registered.set(fullMeta.name, { fn: fn as UserCustomFn, meta: fullMeta });
    out.push(fullMeta);
  };
  return new Proxy(
    {},
    {
      get(_, prop) {
        if (prop === "AddCustomFunction") return add;
        if (typeof prop !== "string" || prop === "then") return undefined;
        return () => {
          throw new MacroError("NotSupported", `Api.${prop} is not available while custom functions are registered`);
        };
      },
    },
  );
}

function load(sources: CustomFunctionSourceEntry[]): {
  functions: RegisteredFunctionMeta[];
  errors: CustomFunctionLoadError[];
} {
  const functions: RegisteredFunctionMeta[] = [];
  const errors: CustomFunctionLoadError[] = [];
  const compiled: Array<{ entry: CustomFunctionSourceEntry; run: CompiledSource }> = [];
  for (const entry of sources) {
    try {
      compiled.push({ entry, run: compile(String(entry.source ?? "")) });
    } catch (err) {
      errors.push({ guid: entry.guid, name: entry.name, message: `${errorName(err)}: ${errorMessage(err)}`, line: lineOf(err) });
    }
  }
  lockdown();
  for (const { entry, run } of compiled) {
    const source = String(entry.source ?? "");
    // ONLYOFFICE parses the JSDoc only when the source carries the tag, and
    // keeps no more blocks than there are calls.
    const docs = source.includes("@customfunction") ? parseJsDoc(source) : [];
    const calls = (source.match(/\.AddCustomFunction\(/g) || []).length;
    docs.length = Math.min(docs.length, calls);
    try {
      run.call(undefined, apiFor(entry, docs, functions, errors), stubFor(entry.guid));
    } catch (err) {
      const message = errorMessage(err);
      errors.push({ guid: entry.guid, name: entry.name, message, line: lineOf(err) });
    }
  }
  return { functions, errors };
}

async function call({ ticket, name, args, address, argAddresses }: CustomFunctionCallMessage): Promise<CallReturn> {
  const entry = registered.get(name);
  if (!entry) return { error: "#NAME?" };
  const { fn, meta } = entry;
  let converted: unknown[];
  try {
    converted = meta.params.map((p, i) => convertArgument(i < args.length ? args[i] : undefined, p));
  } catch (err) {
    if (err instanceof CellError) return { error: err.token };
    return { error: "#VALUE!" };
  }
  const context = {
    address,
    args: (argAddresses || []).map((a) => (a ? { address: a } : undefined)),
  };
  post({ type: "started", ticket });
  try {
    let out = fn.apply(context, converted);
    if (out && (typeof out === "object" || typeof out === "function") && "then" in out && typeof (out as { then: unknown }).then === "function") {
      out = await (out as PromiseLike<unknown>);
    }
    return convertAnswer(out, meta.returns);
  } catch (err) {
    // An unhandled exception is #VALUE!, as in Excel and ONLYOFFICE.
    return { error: "#VALUE!", message: errorMessage(err) };
  }
}

listen("message", async (ev) => {
  const m = (ev.data || {}) as WorkerInMessage;
  if (m.type === "load") {
    if (loaded) return;
    loaded = true;
    const loadMsg = m as CustomFunctionLoadMessage;
    let result: { functions: RegisteredFunctionMeta[]; errors: CustomFunctionLoadError[] };
    try {
      result = load(Array.isArray(loadMsg.sources) ? (loadMsg.sources as CustomFunctionSourceEntry[]) : []);
    } catch (err) {
      result = { functions: [], errors: [{ message: `${errorName(err)}: ${errorMessage(err)}` }] };
    }
    post({
      type: "loaded",
      functions: result.functions.map(({ guid, ...meta }) => ({ ...meta, guid })),
      errors: result.errors,
    });
  } else if (m.type === "call" && loaded) {
    const callMsg = m as CustomFunctionCallMessage;
    const value = await call(callMsg);
    const message = value && typeof value === "object" && !Array.isArray(value) && "message" in value ? value.message : undefined;
    if (message !== undefined && value && typeof value === "object" && !Array.isArray(value)) {
      delete (value as { message?: string }).message;
    }
    post({ type: "result", ticket: callMsg.ticket, value, message });
  }
});
