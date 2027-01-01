// SPDX-License-Identifier: Apache-2.0

import { editorSignal } from "./domRoot";
import { setSheetsUi } from "./sheetsUiStore";
import { wasm } from "./editor.core";
import { engineModule } from "./editor.macros";

export const PART_ITEMS = 4096;
const SLICE_MS = 8;
const BOOT_LIMIT_MS = 20_000;

interface FileJob {
  cancelled: boolean;
  worker: Worker | null;
  onCancel: (() => void) | null;
  cancel(): void;
}

export interface OpenClock {
  serial: number;
  seed: number;
}

export type OpenInWorkerResult =
  | { outcome: "ready"; install(): void; discard(): void }
  | { outcome: "error"; error: unknown }
  | { outcome: "cancelled" }
  | { outcome: "unavailable" }
  | { outcome: "busy" };

export interface SaveTarget {
  ext: string;
  delim?: number;
  sheet?: number;
}

export type SaveInWorkerResult =
  | { outcome: "ok"; bytes?: Uint8Array; text?: string }
  | { outcome: "error"; error: unknown }
  | { outcome: "cancelled" }
  | { outcome: "unavailable" }
  | { outcome: "busy" };

type OpenPromiseResult =
  | { outcome: "ready"; report: string }
  | { outcome: "error"; error: unknown }
  | { outcome: "cancelled" };

type WorkerBootMsg = { type?: string };

type OpenWorkerMsg =
  | { type: "opened"; total: number; report: string }
  | { type: "part"; bytes: ArrayBuffer }
  | { type: "done" }
  | { type: "error"; message: string };

type SaveWorkerMsg =
  | { type: "bytes"; bytes: ArrayBuffer }
  | { type: "text"; text: string }
  | { type: "error"; message: string };

let forceMainThread = false;
let active: FileJob | null = null;

export function cancelFileJob(): void {
  if (active) active.cancel();
}

export function yieldTask(): Promise<void> {
  return new Promise<void>((resolve) => {
    const ch = new MessageChannel();
    ch.port1.onmessage = () => resolve();
    ch.port2.postMessage(0);
  });
}

export function yieldFrame(): Promise<void> {
  return new Promise<void>((resolve) => {
    let done = false;
    const go = (): void => { if (!done) { done = true; resolve(); } };
    requestAnimationFrame(() => yieldTask().then(go));
    setTimeout(go, 100);
  });
}

function showProgress(label: string, fraction: number | null): void {
  const pct = fraction === null ? null : Math.max(0, Math.min(100, Math.round(fraction * 100)));
  setSheetsUi({ statusText: label, statusKind: "normal", fileProgress: { label, pct } });
}

function hideProgress(): void {
  setSheetsUi({ fileProgress: null });
}

function onKey(e: KeyboardEvent): void {
  if (e.key !== "Escape" || !active) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  cancelFileJob();
}

async function startWorker(job: FileJob): Promise<Worker | null> {
  if (forceMainThread || typeof Worker === "undefined") return null;
  let module: WebAssembly.Module | undefined;
  try { module = await engineModule(); } catch { module = undefined; }
  if (job.cancelled) return null;
  let worker: Worker;
  try {
    worker = new Worker(new URL("./file.worker.ts", import.meta.url), { type: "module" });
  } catch {
    return null;
  }
  job.worker = worker;
  const ready = await new Promise<boolean>((resolve) => {
    const timer = setTimeout(() => resolve(false), BOOT_LIMIT_MS);
    const done = (ok: boolean): void => { clearTimeout(timer); resolve(ok); };
    job.onCancel = () => done(false);
    worker.onerror = (e) => { e.preventDefault?.(); done(false); };
    worker.onmessage = (ev: MessageEvent<WorkerBootMsg | null>) => done(ev.data?.type === "ready");
    worker.postMessage({ type: "boot", module });
  });
  job.onCancel = null;
  if (!ready) {
    try { worker.terminate(); } catch {}
    job.worker = null;
    return null;
  }
  return worker;
}

function beginJob(): FileJob | null {
  if (active) return null;
  const job: FileJob = {
    cancelled: false,
    worker: null,
    onCancel: null,
    cancel() {
      if (this.cancelled) return;
      this.cancelled = true;
      try { this.worker?.terminate(); } catch {}
      this.onCancel?.();
    },
  };
  active = job;
  document.addEventListener("keydown", onKey, { capture: true, signal: editorSignal() });
  return job;
}

function endJob(job: FileJob): void {
  if (active === job) active = null;
  document.removeEventListener("keydown", onKey, true);
  hideProgress();
}

export async function openInWorker(
  bytes: Uint8Array,
  ext: string,
  name: string,
  budgetMs: number,
  clock: OpenClock | null,
): Promise<OpenInWorkerResult> {
  const job = beginJob();
  if (!job) return { outcome: "busy" };
  const label = `Opening '${name}'`;
  try {
    showProgress(label, null);
    const worker = await startWorker(job);
    if (job.cancelled) return { outcome: "cancelled" };
    if (!worker) return { outcome: "unavailable" };
    wasm.session_receive_begin();
    const result = await new Promise<OpenPromiseResult>((resolve) => {
      const queue: Uint8Array[] = [];
      let total = 0;
      let report = "[]";
      let finished = false;
      let pumping = false;
      let failed: unknown = null;
      job.onCancel = () => resolve({ outcome: "cancelled" });
      const settle = (): void => {
        if (failed) resolve({ outcome: "error", error: failed });
        else if (finished && !queue.length) resolve({ outcome: "ready", report });
      };
      const pump = async (): Promise<void> => {
        if (pumping) return;
        pumping = true;
        while (queue.length && !job.cancelled && !failed) {
          const until = performance.now() + SLICE_MS;
          let received = 0;
          while (queue.length && performance.now() < until) {
            const next = queue.shift();
            if (!next) break;
            try {
              received = wasm.session_receive_part(next);
            } catch (e) {
              failed = e;
              queue.length = 0;
              break;
            }
          }
          if (total > 0 && received) showProgress(label, received / total);
          await yieldTask();
        }
        pumping = false;
        if (!job.cancelled) settle();
      };
      worker.onerror = (e) => {
        e.preventDefault?.();
        failed = new Error(e.message || "the file worker failed");
        settle();
      };
      worker.onmessage = (ev: MessageEvent<OpenWorkerMsg | null>) => {
        const m = ev.data;
        if (!m) return;
        if (m.type === "opened") {
          total = m.total;
          report = m.report;
          showProgress(label, 0);
        } else if (m.type === "part") {
          queue.push(new Uint8Array(m.bytes));
          pump();
        } else if (m.type === "done") {
          finished = true;
          if (!pumping) settle();
        } else if (m.type === "error") {
          failed = new Error(m.message);
          settle();
        }
      };
      const copy = bytes.slice().buffer;
      worker.postMessage({ type: "open", ext, bytes: copy, budgetMs, clock, partItems: PART_ITEMS }, [copy]);
    });
    if (result.outcome !== "ready") {
      try { wasm.session_receive_cancel(); } catch {}
      return result;
    }
    return {
      outcome: "ready",
      install() {
        wasm.session_receive_finish_opened(ext, result.report, bytes);
      },
      discard() {
        try { wasm.session_receive_cancel(); } catch {}
      },
    };
  } finally {
    try { job.worker?.terminate(); } catch {}
    endJob(job);
  }
}

export async function saveInWorker(what: SaveTarget, name: string): Promise<SaveInWorkerResult> {
  const job = beginJob();
  if (!job) return { outcome: "busy" };
  const label = `Saving '${name}'`;
  try {
    showProgress(label, null);
    const worker = await startWorker(job);
    if (job.cancelled) return { outcome: "cancelled" };
    if (!worker) return { outcome: "unavailable" };
    const total = wasm.session_transfer_begin();
    const format = wasm.session_format();
    return await new Promise<SaveInWorkerResult>((resolve) => {
      job.onCancel = () => resolve({ outcome: "cancelled" });
      worker.onerror = (e) => {
        e.preventDefault?.();
        resolve({ outcome: "error", error: new Error(e.message || "the file worker failed") });
      };
      worker.onmessage = (ev: MessageEvent<SaveWorkerMsg | null>) => {
        const m = ev.data;
        if (!m) return;
        if (m.type === "bytes") resolve({ outcome: "ok", bytes: new Uint8Array(m.bytes) });
        else if (m.type === "text") resolve({ outcome: "ok", text: m.text });
        else if (m.type === "error") resolve({ outcome: "error", error: new Error(m.message) });
      };
      worker.postMessage({ type: "receive" });
      (async () => {
        for (;;) {
          if (job.cancelled) return;
          const until = performance.now() + SLICE_MS;
          let last = false;
          while (performance.now() < until) {
            const part = wasm.session_transfer_next(PART_ITEMS);
            if (!part.length) { last = true; break; }
            const buf = part.buffer.slice(part.byteOffset, part.byteOffset + part.byteLength);
            worker.postMessage({ type: "part", bytes: buf }, [buf]);
          }
          if (last) break;
          if (total > 0) showProgress(label, wasm.session_transfer_sent() / total);
          await yieldTask();
        }
        showProgress(label, null);
        worker.postMessage({ type: "write", ext: what.ext, format, delim: what.delim || 0, sheet: what.sheet || 0 });
      })().catch((e) => resolve({ outcome: "error", error: e }));
    });
  } finally {
    try { wasm.session_transfer_cancel(); } catch {}
    try { job.worker?.terminate(); } catch {}
    endJob(job);
  }
}
