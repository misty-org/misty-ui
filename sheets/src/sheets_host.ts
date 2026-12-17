// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { maybeCurrentScope } from "./scope";

/** The app the editor runs inside: it hands the workbook in, keeps what is saved and hears about edits, in place of
 *  the file picker, the download and the startup URL. */
export interface SheetsHost {
  document?: { bytes: Uint8Array; name: string } | null;
  save?(file: { bytes: Uint8Array; name: string; mimeType: string; format: string }): void | Promise<void>;
  changed?(): void;
  bindSave?(save: () => void): void;
  bindRemoteBytes?(apply: (bytes: Uint8Array) => void | Promise<void>): void;
  bindRemoteOp?(apply: (wire: string, revision: number) => void | Promise<void>): void;
  emitCollabOp?(wire: string): void;
}

let current: SheetsHost | null = null;

export function setSheetsHost(host: SheetsHost | null) {
  current = host;
}

export const sheetsHost = (): SheetsHost | null => maybeCurrentScope()?.host ?? current;
