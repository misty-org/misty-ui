// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { d, has, list, n, t } from "./i18n";
import { localizeShortcutText } from "./shortcut_labels";

const words = { t, n, d, list, has };

/** The editor's words for a component: `const { t } = useT()`. */
export function useT() {
  return words;
}

/** A control's own tooltip.
 *
 *  A disabled control has to say WHY, so the shell swaps its tooltip for the
 *  reason and must put the real one back afterwards, with the keyboard's own
 *  glyphs in place of the ⌘ the strings carry. */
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
