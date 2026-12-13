// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { Fragment, useCallback } from "react";
import { BREAK_COMMANDS, breaksMenuHooks } from "../src/break_commands";
import { useT } from "../src/localize";
import { controlProps, ribbonFace, useControl } from "../src/control_state";
import { usePopoverMenu, usePopoverTrigger } from "../src/popover_manager";
import { useElementRef, useScope } from "../src/scope";

/** One Breaks dropdown (`break_commands.ts`): the same seven rows under either face, each running its own
 *  command. */
export function BreaksMenu({ id, popover }: { id: string; popover: string }) {
  const { t } = useT();
  const scope = useScope();
  const menu = usePopoverMenu(popover);
  return (
    <div id={id} className="context-menu" role="menu" aria-label={t("panelInsert.breaks.label")} {...menu}>
      {BREAK_COMMANDS.map((row, at) => (
        <Fragment key={row.command}>
          {at === 3 ? <div className="menu-divider" /> : null}
          <button
            type="button"
            role="menuitem"
            className="menu-item"
            data-command={row.command}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.preventDefault();
              breaksMenuHooks(scope).run(popover, row.command);
            }}
          >
            {t(row.labelKey)}
          </button>
        </Fragment>
      ))}
    </div>
  );
}

/** `editor.html` line 2676. */
export function InsertBreaksMenu() {
  return <BreaksMenu id="insertBreaksMenu" popover="insertBreaks" />;
}

/** A Breaks dropdown's trigger, on the Insert or the Layout band (`#insertBreaksBtn`, `#layoutBreaksBtn`): it opens
 *  its `BreaksMenu`, its enablement and tooltip from what the surface table writes (`reflectControl`). */
export function BreaksButton({ id, popover, menu }: { id: string; popover: string; menu: string }) {
  const { t } = useT();
  const trigger = usePopoverTrigger(popover);
  const { state } = useControl<HTMLButtonElement>(`popover:${popover}:button`);
  const handOver = useElementRef<HTMLButtonElement>(id);
  const triggerRef = trigger.ref;
  const ref = useCallback(
    (element: HTMLButtonElement | null) => {
      triggerRef(element);
      handOver(element);
    },
    [triggerRef, handOver],
  );
  const rendered = controlProps(state, { title: t("panelInsert.insertBreak.title") });
  return (
    <button
      {...ribbonFace(`#${id}`)}
      ref={ref}
      id={id}
      type="button"
      className="fmt"
      title={rendered.title}
      aria-label={t("panelInsert.breaks.label")}
      aria-haspopup="menu"
      aria-controls={menu}
      aria-expanded={trigger["aria-expanded"]}
      disabled={rendered.disabled ?? true}
      hidden={rendered.hidden}
      onMouseDown={trigger.onMouseDown}
      onClick={trigger.onClick}
    >
      <span className="ms" aria-hidden="true">
        insert_page_break
      </span>
    </button>
  );
}
