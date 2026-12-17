// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { maybeCurrentScope } from "./scope";

/** The app the editor runs inside: it hands the presentation in, keeps what is saved and hears about edits, in place
 *  of the file picker, the download and browser drafts. */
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
