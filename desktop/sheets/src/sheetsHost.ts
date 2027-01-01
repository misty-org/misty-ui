// SPDX-License-Identifier: Apache-2.0

import { maybeCurrentScope } from "./scope";

export interface SheetsHost {
  document?: { bytes: Uint8Array; name: string } | null;
  save?(file: { bytes: Uint8Array; name: string; mimeType: string; format: string }): void | Promise<void>;
  changed?(): void;
  bindSave?(save: () => void): void;
  bindRemoteBytes?(apply: (bytes: Uint8Array) => void | Promise<void>): void;
}

let current: SheetsHost | null = null;

export function setSheetsHost(host: SheetsHost | null) {
  current = host;
}

export const sheetsHost = (): SheetsHost | null => maybeCurrentScope()?.host ?? current;
