// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback, type ReactNode } from "react";
import { useControl } from "../src/control_state";
import { useT } from "../src/localize";
import { useElementRef } from "../src/scope";

interface HeaderModeRowProps {
  mode: string;
  icon: string;
  label: string;
  noteId: string;
  children: ReactNode;
}

function HeaderModeRow({ mode, icon, label, noteId, children }: HeaderModeRowProps) {
  const { ref: controlRef, state } = useControl<HTMLButtonElement>(`reviewMode:${mode}`);
  const elementRef = useElementRef<HTMLButtonElement>(`reviewMode:${mode}`);
  const ref = useCallback(
    (element: HTMLButtonElement | null) => {
      controlRef(element);
      elementRef(element);
    },
    [controlRef, elementRef],
  );
  return (
    <button
      ref={ref}
      type="button"
      className="menu-item header-mode-item"
      role="menuitemradio"
      aria-checked={state.checked ?? mode === "editing"}
      aria-disabled={state.ariaDisabled ? true : undefined}
      title={state.title ?? undefined}
      data-review-mode={mode}
      aria-describedby={noteId}
    >
      <span className="ms" aria-hidden="true">
        {icon}
      </span>
      <span className="header-mode-item-text">
        <span className="header-mode-item-label">{label}</span>
        {children}
      </span>
    </button>
  );
}

/** `editor.html` line 2873: the editing-mode menu, whose rows' state (`aria-checked`, `aria-disabled` with its reason
 *  on `title`) the review code writes through `reflectControl`. The header control's popover places and shows it. */
export function HeaderModeMenu() {
  const { t } = useT();
  const ref = useElementRef<HTMLDivElement>("headerModeMenu");
  return (
    <div ref={ref} id="headerModeMenu" className="context-menu header-mode-menu" role="menu" aria-label={t("ui.editingMode.label")} hidden>
      <HeaderModeRow mode="editing" icon="edit" label={t("reviewModeControl.editing")} noteId="headerModeEditingNote">
        <span id="headerModeEditingNote" className="header-mode-item-note" aria-hidden="true">
          {t("headerMode.editing.note")}
        </span>
      </HeaderModeRow>
      <HeaderModeRow mode="suggesting" icon="rate_review" label={t("reviewModeControl.suggesting")} noteId="headerModeSuggestingNote">
        <span id="headerModeSuggestingNote" className="header-mode-item-note" aria-hidden="true">
          {t("headerMode.suggesting.note")}
        </span>
      </HeaderModeRow>
      <HeaderModeRow mode="viewing" icon="visibility" label={t("reviewModeControl.readOnly")} noteId="headerModeViewingNote">
        <span id="headerModeViewingNote" className="header-mode-item-note" aria-hidden="true">
          {t("headerMode.readOnly.note")}
        </span>
      </HeaderModeRow>
    </div>
  );
}
