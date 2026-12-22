// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Opening and saving off the page's thread (`PERF-16`): one dedicated worker
// per job, driven by `editor.files.js`.
//
// The worker loads the same engine the page did (the page hands over the
// compiled module so this is an instantiation, not a compile). The two engines
// share nothing — no `SharedArrayBuffer` without cross-origin isolation, which
// the static host cannot send (see `macro.worker.js`) — so a workbook crosses
// as bounded transfer parts (`misty_sheets_model::transfer`), each read on the
// receiving side in a few milliseconds.
//
// - **open**: `session_open_as` here, under every admission bound and the
//   time budget the page asks for — the same call the main-thread open makes —
//   then the parts out, one message each, buffers transferred.
// - **save**: parts in, `session_receive_finish_copy`, then the ordinary
//   `session_save_as` / `session_save_delimited` writer, bytes transferred back.
//
// A cancelled job is a terminated worker: nothing here writes anywhere, so
// there is nothing to undo.

import initWasm, * as wasmGlue from "../pkg/misty_sheets_wasm";
import type { InitInput } from "../pkg/misty_sheets_wasm";

type WasmModule = typeof wasmGlue;

export interface WorkerClock {
  serial: number;
  seed: number;
}

export type FileWorkerRequest =
  | { type: "boot"; module?: InitInput }
  | {
      type: "open";
      ext: string;
      bytes: ArrayBufferLike;
      budgetMs?: number;
      clock?: WorkerClock | null;
      partItems: number;
    }
  | { type: "receive" }
  | { type: "part"; bytes: ArrayBufferLike }
  | { type: "write"; ext: string; format: string; delim?: number; sheet: number };

interface WorkerScope {
  onmessage: ((ev: MessageEvent<FileWorkerRequest | undefined>) => void | Promise<void>) | null;
  postMessage(message: unknown, transfer?: Transferable[]): void;
}

const workerSelf = self as unknown as WorkerScope;

let glue: WasmModule | null = null;

function requireGlue(): WasmModule {
  if (!glue) throw new Error("file worker is not booted");
  return glue;
}

function fail(err: unknown): void {
  const message =
    typeof err === "object" && err !== null && "message" in err && (err as { message: unknown }).message
      ? String((err as { message: unknown }).message)
      : String(err);
  workerSelf.postMessage({ type: "error", message });
}

function postBytes(type: string, bytes: Uint8Array, extra: Record<string, unknown> = {}): void {
  // A view into wasm memory is copied out once; the copy is transferred.
  const buf = bytes.slice().buffer;
  workerSelf.postMessage({ type, bytes: buf, ...extra }, [buf]);
}

async function boot(module?: InitInput): Promise<void> {
  await initWasm({
    module_or_path: module ?? new URL("../pkg/misty_sheets_wasm_bg.wasm", import.meta.url),
  });
  glue = wasmGlue;
}

function open({
  ext,
  bytes,
  budgetMs,
  clock,
  partItems,
}: Extract<FileWorkerRequest, { type: "open" }>): void {
  const engine = requireGlue();
  engine.session_set_time_budget_ms(typeof budgetMs === "number" && Number.isFinite(budgetMs) ? budgetMs : -1);
  try {
    engine.session_open_as(ext, new Uint8Array(bytes));
  } finally {
    engine.session_clear_time_budget();
  }
  // The page would set its clock on the new session next, and that is a full
  // recalculation; it runs here instead, under the page's own two numbers,
  // and the page adopts them without repeating it.
  if (clock) engine.session_set_clock(clock.serial, clock.seed);
  const report = engine.session_opened_report();
  const total = engine.session_transfer_begin();
  workerSelf.postMessage({ type: "opened", report, total });
  for (;;) {
    const part = engine.session_transfer_next(partItems);
    if (!part.length) break;
    postBytes("part", part);
  }
  workerSelf.postMessage({ type: "done" });
}

function write({
  ext,
  format,
  delim,
  sheet,
}: Extract<FileWorkerRequest, { type: "write" }>): void {
  const engine = requireGlue();
  engine.session_receive_finish_copy(format);
  if (delim) {
    workerSelf.postMessage({ type: "text", text: engine.session_save_delimited(sheet, delim) });
  } else {
    postBytes("bytes", engine.session_save_as(ext));
  }
}

workerSelf.onmessage = async (ev: MessageEvent<FileWorkerRequest | undefined>) => {
  const m = ev.data;
  if (!m) return;
  try {
    if (m.type === "boot") {
      await boot(m.module);
      workerSelf.postMessage({ type: "ready" });
    } else if (m.type === "open") {
      open(m);
    } else if (m.type === "receive") {
      requireGlue().session_receive_begin();
    } else if (m.type === "part") {
      requireGlue().session_receive_part(new Uint8Array(m.bytes));
    } else if (m.type === "write") {
      write(m);
    }
  } catch (err: unknown) {
    fail(err);
  }
};
