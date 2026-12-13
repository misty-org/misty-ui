// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { currentScope, defineLocal, defineSlice, elementOf, type DocsScope } from "./scope";

/** What the link chip shows: whether it is open, its kind line and target (null kind or action reads the
 *  localized "External link" / "Open"), whether the link is internal (no Edit or Remove) and whether its action
 *  can run. */
export const linkChipSlice = defineSlice("linkChip", () => ({
  shown: false,
  kind: null as string | null,
  target: "",
  action: null as string | null,
  resolved: true,
  internal: false,
}));

/** The chip's three buttons, bound by the pointer module that owns the active link. */
export const linkChipHooks = defineLocal("linkChipHooks", () => ({
  action: () => {},
  edit: () => {},
  remove: () => {},
}));

export function installLinkChipWiring(scope: DocsScope = currentScope()) {
  const linkChip = elementOf<HTMLElement>(scope, "linkChip")!;
  const linkChipKind = elementOf<HTMLElement>(scope, "linkChipKind")!;
  const linkChipTarget = elementOf<HTMLElement>(scope, "linkChipTarget")!;
  const linkChipAction = elementOf<HTMLButtonElement>(scope, "linkChipAction")!;
  const linkChipEdit = elementOf<HTMLButtonElement>(scope, "linkChipEdit")!;
  const linkChipRemove = elementOf<HTMLButtonElement>(scope, "linkChipRemove")!;
  return {
    linkChip, linkChipKind, linkChipTarget, linkChipAction, linkChipEdit, linkChipRemove,
  };
}
