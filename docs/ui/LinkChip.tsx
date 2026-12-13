// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { linkChipHooks, linkChipSlice } from "../src/link_chip_wiring";
import { useElementRef, useScope, useSlice } from "../src/scope";

/** `editor.html` line 4399: the link chip, from `linkChipSlice` (`link_chip_wiring.ts`). Its place is set by
 *  `editor_pointer.ts` after measuring it. */
export function LinkChip() {
  const { t } = useT();
  const scope = useScope();
  const shown = useSlice(linkChipSlice, (s) => s.shown);
  const kind = useSlice(linkChipSlice, (s) => s.kind);
  const target = useSlice(linkChipSlice, (s) => s.target);
  const action = useSlice(linkChipSlice, (s) => s.action);
  const resolved = useSlice(linkChipSlice, (s) => s.resolved);
  const internal = useSlice(linkChipSlice, (s) => s.internal);
  return (
    <div
      ref={useElementRef("linkChip")}
      id="linkChip"
      className="link-chip"
      role="dialog"
      aria-label={t("ui.documentLink.label")}
      hidden={!shown}
      onMouseDown={(event) => {
        // Keep the model selection visible while the host control receives the click.
        event.preventDefault();
      }}
    >
      <span className="link-chip-icon" aria-hidden="true">
        <span className="ms" aria-hidden="true">
          link
        </span>
      </span>
      <span className="link-chip-copy">
        <span ref={useElementRef("linkChipKind")} id="linkChipKind" className="link-chip-kind">
          {kind ?? t("linkChip.externalLink")}
        </span>
        <span ref={useElementRef("linkChipTarget")} id="linkChipTarget" className="link-chip-target" title={target || undefined}>
          {target}
        </span>
      </span>
      <button ref={useElementRef("linkChipEdit")} id="linkChipEdit" type="button" className="link-chip-action" hidden={internal} onClick={() => linkChipHooks(scope).edit()}>
        {t("linkChip.edit")}
      </button>
      <button ref={useElementRef("linkChipRemove")} id="linkChipRemove" type="button" className="link-chip-action link-chip-danger" hidden={internal} onClick={() => linkChipHooks(scope).remove()}>
        {t("linkChip.remove")}
      </button>
      <button ref={useElementRef("linkChipAction")} id="linkChipAction" type="button" className="link-chip-action" disabled={!resolved} onClick={() => linkChipHooks(scope).action()}>
        {action ?? t("linkChip.open")}
      </button>
    </div>
  );
}
