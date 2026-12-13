// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { Fragment, useCallback, useRef, type KeyboardEvent } from "react";
import { ribbonHooks, stylesMenuSlice } from "../src/editor_ribbon";
import { useT } from "../src/localize";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { styleSlug } from "../src/style_picker";
import { styleDisplayName } from "../src/style_names";

// Up/Down move between the options while the menu is open, matching every other
// product popover in the band and the WAI-ARIA listbox pattern. Enter and Space
// activate a focused option natively (they are <button>s).
const STYLE_ROVE_STEP: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };

/** Builds one option row, drawn IN the style it applies — with a tick on the one
 *  the caret is already in, which is how Docs and every menu-shaped picker says
 *  "you are here". */
function StyleOption({ name, selected }: { name: string; selected: boolean }) {
  const scope = useScope();
  const preview = useCallback(
    (label: HTMLSpanElement | null) => {
      if (label) ribbonHooks(scope).previewStyle(label, name);
    },
    [scope, name],
  );
  return (
    <button
      type="button"
      className={`menu-item style-option style-option-${styleSlug(name)}${selected ? " is-selected" : ""}`}
      data-style={name}
      role="option"
      aria-selected={selected}
      onClick={() => ribbonHooks(scope).chooseStyle(name)}
    >
      <span className="menu-check" aria-hidden="true" />
      <span ref={preview} className="style-option-name">
        {styleDisplayName(name)}
      </span>
    </button>
  );
}

/** `editor.html` line 2438: Home ▸ Styles' menu, its rows from `stylesMenuSlice` (`editor_ribbon.ts`). It opens
 *  through the popover `editor_format_painter.ts` registers on `#stylesTrigger`, which writes its `hidden`. */
export function StylesMenu() {
  const { t } = useT();
  const scope = useScope();
  const menu = useElementRef<HTMLDivElement>("stylesMenu");
  const input = useElementRef<HTMLInputElement>("stylesMenuInput");
  const list = useRef<HTMLDivElement | null>(null);
  const groups = useSlice(stylesMenuSlice, (state) => state.groups);
  const query = useSlice(stylesMenuSlice, (state) => state.query);
  const active = useSlice(stylesMenuSlice, (state) => state.active);
  const empty = useSlice(stylesMenuSlice, (state) => state.empty);
  const generation = useSlice(stylesMenuSlice, (state) => state.generation);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const options = [...(list.current?.querySelectorAll<HTMLElement>(".style-option") ?? [])];
    if (!options.length) return;
    const at = options.indexOf(document.activeElement as HTMLElement);
    const step = STYLE_ROVE_STEP[event.key];
    let next: number;
    if (step) next = at < 0 ? (step > 0 ? 0 : options.length - 1) : (at + step + options.length) % options.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = options.length - 1;
    else return;
    event.preventDefault();
    options[next].focus();
  };
  return (
    <div ref={menu} id="stylesMenu" className="context-menu styles-menu" hidden role="dialog" aria-label={t("ui.paragraphStyles.label")} onKeyDown={onKeyDown}>
      <div className="font-menu-search">
        <span className="ms" aria-hidden="true">
          search
        </span>
        {" "}
        <input
          ref={input}
          id="stylesMenuInput"
          type="text"
          placeholder={t("stylesMenu.searchStyles.placeholder")}
          autoComplete="off"
          spellCheck="false"
          aria-label={t("stylesMenu.searchParagraphStyles.label")}
          aria-controls="stylesMenuList"
          value={query}
          onChange={(event) => ribbonHooks(scope).searchStyles(event.currentTarget.value)}
        />
      </div>
      <div ref={list} id="stylesMenuList" className="styles-menu-list" role="listbox" aria-label={t("stylesMenu.paragraphStyles.label")}>
        {groups.map((group, at) => (
          <Fragment key={at}>
            {group.heading === null ? null : <div className="menu-heading">{group.heading}</div>}
            {group.names.map((name) => (
              <StyleOption key={`${generation}:${name}`} name={name} selected={name === active} />
            ))}
          </Fragment>
        ))}
      </div>
      <div id="stylesMenuEmpty" className="font-menu-empty" hidden={!empty}>
        {t("stylesMenu.noMatchingStyles")}
      </div>
    </div>
  );
}
