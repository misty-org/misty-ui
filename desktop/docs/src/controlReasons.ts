// SPDX-License-Identifier: Apache-2.0

import { authoredTitle } from "./localize";
import { t } from "./i18n";
import { reflectControl } from "./controlState";

export const INSERT_REASON_KEYS = Object.freeze({
  range: "insert.reason.linkNeedsText",
  doc: "command.needsDocument",
});

export interface ControlEnablement {
  enabled: boolean;
  reasonKey: string;
}

export function listNumberingStates({ hasCaret, listKind, canContinue }: { hasCaret: boolean; listKind: string; canContinue: () => boolean }): { restart: ControlEnablement; continue: ControlEnablement } {
  const numbered = !!hasCaret && listKind === "numbered";
  const continuable = numbered && !!canContinue();
  return {
    restart: { enabled: numbered, reasonKey: "list.reason.notNumbered" },
    continue: {
      enabled: continuable,
      reasonKey: numbered ? "list.reason.nothingToContinue" : "list.reason.notNumbered",
    },
  };
}

export function reflectEnablement(
  control: HTMLElement | null | undefined,
  { enabled, reasonKey }: ControlEnablement,
  platform?: string,
): void {
  if (!control) return;
  if (control.dataset.enabledTitle === undefined) control.dataset.enabledTitle = control.getAttribute("title") ?? "";
  const title = enabled ? authoredTitle(control, platform) : t(reasonKey);
  reflectControl(control, { disabled: !enabled, title: title || null });
}
