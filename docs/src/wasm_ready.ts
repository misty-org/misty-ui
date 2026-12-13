// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import init from "../pkg/casual_doc_wasm";

let initPromise: Promise<unknown> | null = null;
let ready = false;

/** Instantiates the Docs WASM engine once per page lifetime, deduplicating concurrent callers. */
export function ensureDocsWasm(options?: Parameters<typeof init>[0]): Promise<unknown> {
  if (ready) return Promise.resolve();
  if (!initPromise) {
    initPromise = Promise.resolve(init(options)).then(
      (result) => {
        ready = true;
        return result;
      },
      (error) => {
        initPromise = null;
        throw error;
      },
    );
  }
  return initPromise;
}

export function isDocsWasmReady(): boolean {
  return ready;
}
