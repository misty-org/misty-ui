// SPDX-License-Identifier: Apache-2.0

import { bumpDocsSync } from "./docsUiStore";

export const SETTINGS_REFRESH = "misty-docs:settings-refresh";

export function announceSettings(_reason?: string, _doc?: unknown, _scope?: unknown): void {
  bumpDocsSync();
}
