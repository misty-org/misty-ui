// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import type { MouseEvent as ReactMouseEvent } from "react";
import { pasteOptionsHooks, pasteOptionsSlice } from "../src/editor_clipboard";
import { useT } from "../src/localize";
import { useElementRef, useScope, useSlice } from "../src/scope";

/** `editor.html` line 4389: the Paste options chip, from `pasteOptionsSlice` (`editor_clipboard.ts`). The clipboard
 *  module places it at the end of the paste. */
export function PasteOptions() {
  const { t } = useT();
  const scope = useScope();
  const hooks = pasteOptionsHooks(scope);
  const shown = useSlice(pasteOptionsSlice, (s) => s.shown);
  const open = useSlice(pasteOptionsSlice, (s) => s.open);
  const opensUp = useSlice(pasteOptionsSlice, (s) => s.opensUp);
  const mergeShown = useSlice(pasteOptionsSlice, (s) => s.mergeShown);
  const press = (run: () => void) => ({
    onMouseDown: (e: ReactMouseEvent) => e.preventDefault(),
    onClick: (e: ReactMouseEvent) => {
      e.preventDefault();
      run();
    },
  });
  return (
    <div
      ref={useElementRef("pasteOptions")}
      id="pasteOptions"
      className={open ? "paste-options is-open" : "paste-options"}
      role="group"
      aria-label={t("ui.pasteOptions.label")}
      hidden={!shown}
      onMouseDown={(e) => {
        if ((e.target as HTMLElement).tagName !== "BUTTON") e.preventDefault();
      }}
    >
      <button
        ref={useElementRef<HTMLButtonElement>("pasteOptionsToggle")}
        id="pasteOptionsToggle"
        type="button"
        className="paste-options-toggle"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="pasteOptionsMenu"
        title={t("pasteOptions.toggle.title")}
        aria-label={t("ui.pasteOptions.label")}
        onMouseDown={(e) => e.preventDefault()}
        onClick={(e) => {
          e.preventDefault();
          hooks.toggle(e.nativeEvent);
        }}
      >
        <span className="ms" aria-hidden="true">
          content_paste
        </span>
        <span className="ms paste-options-caret" aria-hidden="true">
          arrow_drop_down
        </span>
      </button>{" "}
      <div
        ref={useElementRef("pasteOptionsMenu")}
        id="pasteOptionsMenu"
        className={opensUp ? "paste-options-menu opens-up" : "paste-options-menu"}
        role="menu"
        aria-label={t("ui.pasteOptions.label")}
        hidden={!open}
        onKeyDown={(e) => hooks.menuKeyDown(e.nativeEvent)}
      >
        <button ref={useElementRef<HTMLButtonElement>("pasteOptionsKeepSource")} id="pasteOptionsKeepSource" type="button" role="menuitemradio" aria-checked="true" className="paste-options-action" title={t("pasteOptions.keepSource.title")} {...press(() => hooks.keepSource())}>
          {t("pasteOptions.keepSource")}
        </button>{" "}
        <button ref={useElementRef<HTMLButtonElement>("pasteOptionsMerge")} id="pasteOptionsMerge" type="button" role="menuitemradio" aria-checked="false" className="paste-options-action" title={t("pasteOptions.keepPastedEmphasisBut.title")} hidden={!mergeShown} {...press(() => hooks.merge())}>
          {t("pasteOptions.matchDestination")}
        </button>{" "}
        <button ref={useElementRef<HTMLButtonElement>("pasteOptionsTextOnly")} id="pasteOptionsTextOnly" type="button" role="menuitemradio" aria-checked="false" className="paste-options-action" title={t("pasteOptions.keepTextOnlyV.title")} {...press(() => hooks.textOnly())}>
          {t("pasteOptions.keepTextOnly")}
        </button>{" "}
        <button ref={useElementRef<HTMLButtonElement>("pasteOptionsPicture")} id="pasteOptionsPicture" type="button" role="menuitemradio" aria-checked="false" className="paste-options-action" title={t("pasteOptions.picture.title")} {...press(() => hooks.picture())}>
          {t("pasteOptions.picture")}
        </button>
      </div>
    </div>
  );
}
