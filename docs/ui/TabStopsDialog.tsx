// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useRef, type KeyboardEvent } from "react";
import { useT } from "../src/localize";
import { useModal, useModalOverlay } from "../src/modal";
import { radioIndex } from "../src/radio_group";
import { elementOf, useElementRef, useScope, useSlice } from "../src/scope";
import { ALIGNMENTS, ALIGNMENT_KEYS, tabStopRowRef, tabStopsHooks, tabStopsSlice, type TabAlign, type TabStopRow } from "../src/tab_stops_dialog";

const LEADERS = ["0", "1", "2", "3", "4", "5"] as const;

function TabStopOption({ row, selected }: { row: TabStopRow; selected: boolean }) {
  const scope = useScope();
  const ref = useElementRef<HTMLButtonElement>(tabStopRowRef(row.position));
  return (
    <li className="bookmark-row">
      <button
        ref={ref}
        type="button"
        className={selected ? "bookmark-goto is-active" : "bookmark-goto"}
        data-position={String(row.position)}
        role="option"
        aria-selected={selected}
        onClick={(event) => {
          event.preventDefault();
          tabStopsHooks(scope).selectRow(row.position);
          event.currentTarget.focus();
        }}
      >
        {row.label}
      </button>
    </li>
  );
}

/** `editor.html` line 3821: Format ▸ Paragraph ▸ Tab stops, from `tabStopsSlice` (`tab_stops_dialog.ts`). */
export function TabStopsDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("tabStops");
  const modal = useModal("tabStops");
  const state = useSlice(tabStopsSlice, (s) => s);
  const positionRef = useElementRef<HTMLInputElement>("tabStopsPosition");
  const defaultRef = useElementRef<HTMLInputElement>("tabStopsDefault");
  const alignButtons = useRef(new Map<TabAlign, HTMLButtonElement>());
  const defaultAtFocus = useRef("");
  const hooks = tabStopsHooks(scope);

  const commitDefault = () => {
    const value = tabStopsSlice.get(scope).defaultInterval;
    if (value === defaultAtFocus.current) return;
    defaultAtFocus.current = value;
    hooks.defaultChanged();
  };

  // The listbox's own keyboard contract: the arrows move between options and
  // choose as they go, which is what makes the list operable without a pointer.
  const onListKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const positions = tabStopsSlice.get(scope).rows.map((row) => row.position);
    const at = positions.findIndex((position) => elementOf(scope, tabStopRowRef(position)) === event.target);
    const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (!step || at === -1) return;
    event.preventDefault();
    const next = positions[Math.min(positions.length - 1, Math.max(0, at + step))];
    if (next === undefined) return;
    elementOf(scope, tabStopRowRef(next))?.focus();
    hooks.selectRow(next);
  };

  const chooseAlign = (align: TabAlign, focus: boolean) => {
    tabStopsSlice.set(scope, { align });
    if (focus) alignButtons.current.get(align)?.focus();
  };

  const onAlignKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const at = ALIGNMENTS.findIndex(({ value }) => alignButtons.current.get(value) === event.target);
    const next = radioIndex(event.key, at, ALIGNMENTS.length);
    if (next === null) return;
    event.preventDefault();
    chooseAlign(ALIGNMENTS[next].value, true);
  };

  const empty = state.rows.length === 0;
  return (
    <div id="tabStopsDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="tabStopsTitle" aria-describedby="tabStopsDescription" {...overlay}>
      <section className="dialog-card dialog-card-compact">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="tabStopsTitle">{t("tabStopsDialog.title")}</h2>
              <p id="tabStopsDescription">{t("tabStopsDialog.descriptionShort")}</p>
            </div>
          </div>
          <button id="tabStopsClose" type="button" className="dialog-close" title={t("fieldDialog.close.title")} aria-label={t("tabStopsDialog.closeTabStops.label")} onClick={() => modal.close()}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <form
          id="tabStopsForm"
          className="dialog-body bookmark-body"
          onSubmit={(event) => {
            event.preventDefault();
            hooks.submit();
          }}
        >
          <label className="dialog-field">
            <span>{t("paragraphAdvanced.tabLeader")}</span>
            <select id="tabStopsLeader" className="dialog-select" value={state.leader} onChange={(event) => tabStopsSlice.set(scope, { leader: event.currentTarget.value })}>
              {LEADERS.map((value) => (
                <option key={value} value={value}>
                  {t(`paragraphAdvanced.leader${value}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="dialog-field">
            <span>{t("paragraphAdvanced.defaultTabs")}</span>
            <input
              ref={defaultRef}
              id="tabStopsDefault"
              type="text"
              inputMode="decimal"
              value={state.defaultInterval}
              onChange={(event) => tabStopsSlice.set(scope, { defaultInterval: event.currentTarget.value })}
              onFocus={(event) => {
                defaultAtFocus.current = event.currentTarget.value;
              }}
              onBlur={commitDefault}
              onKeyDown={(event) => {
                if (event.key === "Enter") commitDefault();
              }}
            />
          </label>
          <div>
            <span id="tabStopsListLabel" className="bookmark-list-head">
              {t("tabStopsDialog.inTheseParagraphs")}
            </span>
            <ul id="tabStopsList" className="bookmark-list" role="listbox" aria-labelledby="tabStopsListLabel" hidden={empty} onKeyDown={onListKeyDown}>
              {state.rows.map((row) => (
                <TabStopOption key={row.position} row={row} selected={row.position === state.selectedPosition} />
              ))}
            </ul>
            <p id="tabStopsEmpty" className="bookmark-empty" hidden={!empty}>
              {t("tabStopsDialog.noneYet")}
            </p>
          </div>
          <div className="bookmark-add">
            <label className="dialog-field">
              {t("layoutPositionBtn.position")}
              <span className="number-control">
                <input
                  ref={positionRef}
                  id="tabStopsPosition"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  spellCheck="false"
                  aria-describedby="tabStopsNote"
                  value={state.position}
                  onChange={(event) => tabStopsSlice.set(scope, { position: event.currentTarget.value })}
                />
                <span>in</span>
              </span>
            </label>
            <p id="tabStopsNote" className="dialog-field-note" role="status" aria-live="polite">
              {state.note}
            </p>
          </div>
          <fieldset className="dialog-group">
            <legend>{t("paragraphPropertiesPanel.alignment")}</legend>
            <div className="segmented" id="tabStopsAlign" role="radiogroup" aria-label={t("paragraphPropertiesPanel.alignment")} onKeyDown={onAlignKeyDown}>
              {ALIGNMENTS.map(({ value }, at) => (
                <button
                  key={value}
                  ref={(element) => {
                    if (element) alignButtons.current.set(value, element);
                    else alignButtons.current.delete(value);
                  }}
                  type="button"
                  data-tabalign={value}
                  role="radio"
                  aria-checked={state.align === value}
                  tabIndex={state.align === value || (!ALIGNMENTS.some((a) => a.value === state.align) && at === 0) ? 0 : -1}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={(event) => {
                    event.preventDefault();
                    chooseAlign(value, false);
                  }}
                >
                  {t(ALIGNMENT_KEYS[value])}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="bookmark-add-row">
            <button id="tabStopsSet" type="submit" className="dialog-button dialog-button-primary">
              {t("tabStopsDialog.set")}
            </button>
            <button id="tabStopsClear" type="button" className="dialog-button" disabled={state.clearDisabled} title={state.clearTitle} onClick={() => hooks.clear()}>
              {t("tabStopsDialog.clear")}
            </button>
            <button id="tabStopsClearAll" type="button" className="dialog-button" disabled={state.clearAllDisabled} title={state.clearAllTitle} onClick={() => hooks.clearAll()}>
              {t("tabStopsDialog.clearAll")}
            </button>
          </div>
        </form>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button id="tabStopsDone" type="button" className="dialog-button" onClick={() => modal.close()}>
              {t("bookmarkDialog.done")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
