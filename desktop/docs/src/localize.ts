// SPDX-License-Identifier: Apache-2.0

import { d, has, list, n, t } from "./i18n";
import { localizeShortcutText } from "./shortcutLabels";

const words = { t, n, d, list, has };

export function useT() {
  return words;
}

export function authoredTitle(button: HTMLElement, platform?: string): string {
  const title = button.dataset.enabledTitle ?? button.title;
  return platform ? localizeShortcutText(title, platform) : title;
}

export interface DocumentStateBadge {
  state: string;
  icon: string;
  key?: string;
  text: string;
}
