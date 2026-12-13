// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback, type MouseEvent } from "react";
import { controlProps, ribbonFace, useCommandControl, useControl } from "../src/control_state";
import { FORMATTING_MARKS, formattingMarksHooks, formattingMarksSlice } from "../src/formatting_marks";
import { useT } from "../src/localize";
import { usePopoverMenu, usePopoverTrigger } from "../src/popover_manager";
import { useElementRef, useScope, useSlice } from "../src/scope";

/** The ¶ split control on Home ▸ Paragraph (`PanelHome`): the main half runs `view.formattingMarks`,
 *  the caret opens `#formattingMarksMenu`. Both are reflected by `formatting_marks.ts`. */
export function FormattingMarksButtons() {
  const { t } = useT();
  const toggle = useCommandControl("formattingMarksBtn", "view.formattingMarks", { title: t("panelHome.formattingMarks.title") });
  const own = useElementRef<HTMLButtonElement>("formattingMarksBtn");
  const { ref: toggleControlRef, ...toggleProps } = toggle.props;
  const toggleRef = useCallback((element: HTMLButtonElement | null) => {
    toggleControlRef(element);
    own(element);
  }, [toggleControlRef, own]);
  const trigger = usePopoverTrigger("formattingMarks");
  const caret = controlProps(useControl("popover:formattingMarks:button").state, { title: t("panelHome.formattingMarksChoose.title") });
  return (
    <span className="list-split">
      <button id="formattingMarksBtn" type="button" className="fmt list-split-main" aria-label={t("panelHome.formattingMarks.label")} {...ribbonFace("#formattingMarksBtn")} ref={toggleRef} {...toggleProps} aria-pressed={toggleProps["aria-pressed"] ?? false} disabled={toggleProps.disabled ?? true}>
        <span className="ms" aria-hidden="true">
          format_paragraph
        </span>
      </button>
      <button id="formattingMarksMenuBtn" type="button" className="fmt list-caret" aria-label={t("panelHome.formattingMarksChoose.label")} aria-haspopup="menu" aria-controls="formattingMarksMenu" {...ribbonFace("#formattingMarksMenuBtn")} {...trigger} title={caret.title} disabled={caret.disabled ?? true}>
        <span className="ms" aria-hidden="true">
          arrow_drop_down
        </span>
      </button>
    </span>
  );
}

/** `editor.html` line 2535: the five switches, each `aria-checked` from `formattingMarksSlice`. */
export function FormattingMarksMenu() {
  const { t } = useT();
  const scope = useScope();
  const menu = usePopoverMenu("formattingMarks");
  const checked = useSlice(formattingMarksSlice, (state) => state.checked);
  const press = (key: string) => (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    formattingMarksHooks(scope).toggleOne(key);
  };
  return (
    <div id="formattingMarksMenu" className="context-menu spacing-menu" role="menu" aria-label={t("ui.formattingMarks.label")} {...menu}>
      <div className="menu-heading">
        {t("formattingMarksMenu.heading")}
      </div>
      {FORMATTING_MARKS.map((mark) => (
        <button key={mark.key} type="button" className="menu-item" data-mark={mark.key} data-command={`view.formattingMarks.${mark.key}`} role="menuitemcheckbox" aria-checked={checked[mark.key] ?? false} onMouseDown={(event) => event.preventDefault()} onClick={press(mark.key)}>
          <span className="menu-check" aria-hidden="true" />
          <span>
            {t(mark.labelKey)}
          </span>
        </button>
      ))}
    </div>
  );
}
