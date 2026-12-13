// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback, useLayoutEffect, useRef, type AriaAttributes, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { useControl } from "../src/control_state";
import { useT } from "../src/localize";
import { usePopover, usePopoverMenu } from "../src/popover_manager";
import { useElementRef, useScope, useSlice } from "../src/scope";
import {
  compactToolbarLocal,
  compactToolbarSlice,
  type CompactButtonView,
  type CompactGroupView,
  type CompactMenuRowView,
  type CompactMenuToggleView,
  type CompactMenuView,
} from "../src/compact_toolbar";

const keep = (event: MouseEvent<HTMLElement>) => event.preventDefault();

function useKeptTrigger(key: string, contributes: boolean) {
  const scope = useScope();
  const name = `popover:${key}:button`;
  const { ref: controlRef, state } = useControl<HTMLButtonElement>(name);
  const popover = usePopover(key);
  const last = useRef<HTMLButtonElement | null>(null);
  const ref = useCallback(
    (element: HTMLButtonElement | null) => {
      controlRef(element);
      if (element) scope.elements.set(name, element);
      const hooks = compactToolbarLocal(scope).hooks;
      if (contributes && hooks) {
        if (last.current && last.current !== element) hooks.contribute(last.current, "para", false);
        if (element) hooks.contribute(element, "para", true);
      }
      last.current = element;
    },
    [scope, name, controlRef, contributes],
  );
  const onClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    if (popover.open) popover.hide();
    else popover.show({ keyboard: event.detail === 0 });
  };
  return { ref, state, props: { ref, "aria-expanded": state.expanded ?? false, onMouseDown: keep, onClick } };
}

function CommandButton({ view }: { view: CompactButtonView }) {
  const scope = useScope();
  const { ref: controlRef, state } = useControl<HTMLButtonElement>(`compact:${view.commandId}`);
  const last = useRef<HTMLButtonElement | null>(null);
  const needs = view.needs;
  const ref = useCallback(
    (element: HTMLButtonElement | null) => {
      controlRef(element);
      const hooks = compactToolbarLocal(scope).hooks;
      if (needs && hooks) {
        if (last.current && last.current !== element) hooks.contribute(last.current, needs, false);
        if (element) hooks.contribute(element, needs, true);
      }
      last.current = element;
    },
    [scope, controlRef, needs],
  );
  return (
    <button
      ref={ref}
      type="button"
      className="ctool"
      data-command-id={view.commandId}
      title={state.title === undefined ? view.title : (state.title ?? undefined)}
      aria-label={view.label}
      aria-pressed={state.pressed ?? (view.toggle ? false : undefined)}
      aria-haspopup={(view.popup ?? undefined) as AriaAttributes["aria-haspopup"]}
      aria-expanded={state.expanded ?? (view.popup ? false : undefined)}
      aria-controls={view.controls ?? undefined}
      data-fmt={view.fmt ?? undefined}
      disabled={state.disabled}
      hidden={state.hidden}
      onMouseDown={keep}
      onClick={(event) => {
        event.preventDefault();
        compactToolbarLocal(scope).hooks?.run(view.commandId, event.currentTarget);
      }}
    >
      <span className="ms" aria-hidden="true">
        {view.icon}
      </span>
    </button>
  );
}

function AlignTrigger() {
  const align = useSlice(compactToolbarSlice, (state) => state.align);
  const trigger = useKeptTrigger("compactAlign", true);
  const name = align?.label ? `Alignment: ${align.label}` : undefined;
  return (
    <button
      id="compactAlignBtn"
      type="button"
      className="ctool ctool-menu"
      aria-haspopup="menu"
      aria-controls="compactAlignMenu"
      aria-label={name}
      title={trigger.state.title === undefined ? name : (trigger.state.title ?? undefined)}
      disabled={trigger.state.disabled}
      {...trigger.props}
    >
      <span className="ms" aria-hidden="true">
        {align?.icon}
      </span>
      <span className="ms ctool-caret" aria-hidden="true">
        arrow_drop_down
      </span>
    </button>
  );
}

function MenuTrigger({ id }: { id: string }) {
  const { t } = useT();
  const view = useSlice(compactToolbarSlice, (state) => state.menus[id]);
  const trigger = useKeptTrigger(id, false);
  const name = view ? t(view.labelKey) : undefined;
  return (
    <button id={`${id}Btn`} type="button" className="ctool ctool-menu" aria-haspopup="menu" aria-controls={`${id}Menu`} aria-label={name} title={name} {...trigger.props}>
      <span className="ms" aria-hidden="true">
        {view?.icon}
      </span>
      <span className="ms ctool-caret" aria-hidden="true">
        arrow_drop_down
      </span>
    </button>
  );
}

function Group({ view, inline }: { view: CompactGroupView; inline: boolean }) {
  const { t } = useT();
  const scope = useScope();
  const tableContext = useSlice(compactToolbarSlice, (state) => state.tableContext);
  const adoptRevision = useSlice(compactToolbarSlice, (state) => state.adoptRevision);
  const measured = useElementRef<HTMLSpanElement>(`compactGroup:${view.group}`);
  const span = useRef<HTMLSpanElement | null>(null);
  const ref = useCallback(
    (element: HTMLSpanElement | null) => {
      span.current = element;
      if (inline) measured(element);
    },
    [inline, measured],
  );
  useLayoutEffect(() => {
    const element = span.current;
    const hooks = compactToolbarLocal(scope).hooks;
    if (!element || !hooks) return;
    const own = [...element.children].filter((child) => !hooks.isAdopted(child));
    let at = 0;
    for (const item of view.items) {
      if (item.kind === "adopt") hooks.adopt(item.control, element, own[at] ?? null);
      else at += 1;
    }
  }, [scope, view, adoptRevision]);
  return (
    <span
      ref={ref}
      className="cgroup"
      data-group={view.group}
      role="group"
      aria-label={view.labelKey ? t(view.labelKey) : (view.label ?? undefined)}
      data-divider={view.divider ? "true" : undefined}
      hidden={view.contextual ? !tableContext : undefined}
    >
      {view.items.map((item) => {
        if (item.kind === "adopt") return null;
        if (item.kind === "align") return <AlignTrigger key="align" />;
        if (item.kind === "menu") return <MenuTrigger key={item.id} id={item.id} />;
        return <CommandButton key={item.commandId} view={item} />;
      })}
    </span>
  );
}

function OverflowButton() {
  const shown = useSlice(compactToolbarSlice, (state) => state.overflowShown);
  const trigger = useKeptTrigger("compactOverflow", false);
  return (
    <button
      id="compactOverflowBtn"
      type="button"
      className="ctool ctool-overflow"
      hidden={!shown}
      aria-haspopup="menu"
      aria-controls="compactOverflowMenu"
      aria-label="More toolbar controls"
      title="More toolbar controls"
      {...trigger.props}
    >
      <span className="ms" aria-hidden="true">
        more_horiz
      </span>
    </button>
  );
}

function Bar() {
  const scope = useScope();
  const groups = useSlice(compactToolbarSlice, (state) => state.groups);
  const folded = useSlice(compactToolbarSlice, (state) => state.folded);
  const overflow = useSlice(compactToolbarSlice, (state) => state.overflow);
  const measure = useSlice(compactToolbarSlice, (state) => state.measure);
  useLayoutEffect(() => {
    if (measure > 0) compactToolbarLocal(scope).hooks?.measure();
  }, [scope, measure]);
  return (
    <>
      {groups
        .filter((group) => !folded.includes(group.group))
        .map((group) => (
          <Group key={group.group} view={group} inline />
        ))}
      {overflow ? <OverflowButton /> : null}
    </>
  );
}

function OverflowMenu() {
  const groups = useSlice(compactToolbarSlice, (state) => state.groups);
  const folded = useSlice(compactToolbarSlice, (state) => state.folded);
  const menu = usePopoverMenu("compactOverflow");
  return (
    <div id="compactOverflowMenu" className="context-menu compact-overflow-menu" role="menu" aria-label="More toolbar controls" {...menu}>
      {groups
        .filter((group) => folded.includes(group.group))
        .map((group) => (
          <Group key={group.group} view={group} inline={false} />
        ))}
    </div>
  );
}

function AlignMenu() {
  const scope = useScope();
  const align = useSlice(compactToolbarSlice, (state) => state.align);
  const menu = usePopoverMenu("compactAlign");
  return (
    <div id="compactAlignMenu" className="context-menu compact-align-menu" role="menu" aria-label="Alignment" {...menu}>
      {align?.rows.map((row) => (
        <button
          key={row.id}
          type="button"
          className="ctool compact-align-item"
          data-command-id={row.id}
          data-align-key={row.alignKey}
          role="menuitemradio"
          aria-checked={row.checked}
          aria-label={row.label}
          title={row.title}
          onMouseDown={keep}
          onClick={(event) => {
            event.preventDefault();
            compactToolbarLocal(scope).hooks?.run(row.id);
          }}
        >
          <span className="ms" aria-hidden="true">
            {row.icon}
          </span>
        </button>
      ))}
    </div>
  );
}

function ValueStrip({ labelKey, view }: { labelKey: string; view: CompactMenuView }) {
  const { t } = useT();
  const scope = useScope();
  const adoptRevision = useSlice(compactToolbarSlice, (state) => state.adoptRevision);
  const strip = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const element = strip.current;
    const hooks = compactToolbarLocal(scope).hooks;
    if (!element || !hooks || !view.strip) return;
    for (const control of view.strip.controls) hooks.adopt(control, element, null);
  }, [scope, view, adoptRevision]);
  return <div ref={strip} className="menu-group menu-value-strip" role="group" data-group={labelKey} aria-label={t(labelKey)} />;
}

function MenuRow({ menu, row }: { menu: string; row: CompactMenuRowView }) {
  const scope = useScope();
  const run = row.disabled
    ? {}
    : {
        onMouseDown: keep,
        onClick: (event: MouseEvent<HTMLButtonElement>) => {
          event.preventDefault();
          compactToolbarLocal(scope).hooks?.activate(menu, row.commandId, event.currentTarget, !!row.stateFrom);
        },
      };
  if (row.stateFrom) {
    return (
      <button
        type="button"
        className="menu-item"
        data-command-id={row.commandId}
        role={row.radio ? "menuitemradio" : "menuitemcheckbox"}
        aria-checked={row.checked}
        data-state-from={row.stateFrom}
        disabled={row.disabled}
        title={row.title ?? undefined}
        {...run}
      >
        <span className="menu-check" aria-hidden="true" />
        <span className="menu-item-label">{row.label}</span>
      </button>
    );
  }
  return (
    <button type="button" className="menu-item" data-command-id={row.commandId} role="menuitem" disabled={row.disabled} title={row.title ?? undefined} {...run}>
      {row.label}
    </button>
  );
}

function MenuToggle({ menu, item }: { menu: string; item: CompactMenuToggleView }) {
  const scope = useScope();
  const run = item.disabled
    ? {}
    : {
        onMouseDown: keep,
        onClick: (event: MouseEvent<HTMLButtonElement>) => {
          event.preventDefault();
          compactToolbarLocal(scope).hooks?.activate(menu, item.commandId, event.currentTarget, true);
        },
      };
  return (
    <button
      type="button"
      className="ctool menu-toggle"
      data-command-id={item.commandId}
      data-state-from={item.stateFrom}
      role="menuitemcheckbox"
      aria-checked={item.checked}
      aria-label={item.label}
      title={item.title}
      disabled={item.disabled}
      {...run}
    >
      <span className="ms" aria-hidden="true">
        {item.icon}
      </span>
    </button>
  );
}

function CommandMenu({ view }: { view: CompactMenuView }) {
  const { t } = useT();
  const menu = usePopoverMenu(view.id);
  return (
    <div id={`${view.id}Menu`} className="context-menu compact-command-menu" role="menu" aria-label={t(view.labelKey)} {...menu}>
      {view.strip ? <ValueStrip labelKey={view.strip.labelKey} view={view} /> : null}
      {view.sections.map((section) => (
        <div key={section.nameKey} className="menu-group" role="group" aria-label={t(section.nameKey)} data-group={section.nameKey}>
          {section.parts.map((part, at) =>
            part.kind === "toggles" ? (
              <div key={`toggles:${at}`} className="menu-toggle-strip">
                {part.items.map((item) => (
                  <MenuToggle key={item.commandId} menu={view.id} item={item} />
                ))}
              </div>
            ) : (
              <MenuRow key={part.commandId} menu={view.id} row={part} />
            ),
          )}
        </div>
      ))}
    </div>
  );
}

/** The compact bar (`compact_toolbar.ts`): its groups inside `#compactToolbar`, which the module is handed as its
 *  host, and the menus `compact_toolbar.mjs` hung off `<body>` because the bar clips. */
export function CompactToolbarLayer() {
  const scope = useScope();
  const hosted = useSlice(compactToolbarSlice, (state) => state.hosted);
  const overflow = useSlice(compactToolbarSlice, (state) => state.overflow);
  const align = useSlice(compactToolbarSlice, (state) => state.align !== null);
  const menus = useSlice(compactToolbarSlice, (state) => state.menus);
  const host = hosted ? (compactToolbarLocal(scope).hooks?.host ?? null) : null;
  return (
    <>
      {host ? createPortal(<Bar />, host) : null}
      {align ? <AlignMenu /> : null}
      {Object.values(menus).map((view) => (
        <CommandMenu key={view.id} view={view} />
      ))}
      {overflow ? <OverflowMenu /> : null}
    </>
  );
}
