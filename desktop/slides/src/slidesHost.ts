// SPDX-License-Identifier: Apache-2.0

import { maybeCurrentScope } from "./scope";

export interface SlidesHost {
  document?: { bytes: Uint8Array; name: string } | null;
  save?(file: { bytes: Uint8Array; name: string; mimeType: string; format: string }): void | Promise<void>;
  changed?(): void;
  bindSave?(save: () => void): void;
  bindRemoteBytes?(apply: (bytes: Uint8Array) => void | Promise<void>): void;
}

let current: SlidesHost | null = null;

export function setSlidesHost(host: SlidesHost | null) {
  current = host;
}

export const slidesHost = (): SlidesHost | null => maybeCurrentScope()?.host ?? current;
