// SPDX-License-Identifier: Apache-2.0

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

const post: (message: unknown) => void = (self.postMessage as (message: unknown) => void).bind(self);
const listen = self.addEventListener.bind(self);
const stubFor = networkStubs(post, listen);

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
    // The JSDoc is parsed only when the source carries the tag, and no more
    // blocks are kept than there are calls.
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
