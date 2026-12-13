// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// One Properties panel (approved design D5, 2026-11-02; ONLYOFFICE's right-hand
// settings panel is the model): Paragraph, Table and Picture properties read as
// ONE panel whose tab follows the selection, instead of three panels built three
// ways. The three existing panels keep their bodies, ids and engine wiring; this
// module gives each the same tab strip under its header, and a tab click swaps
// which of them is open in the same docked slot.
//
// A tab shows only when it applies: Paragraph whenever there is a caret, Table
// while the caret is in a table (the contextual Table ribbon tab is enabled),
// Picture while an object is selected. A strip with a single tab is hidden.
//
// Complexity: O(1) per refresh (three panels, three tabs); refreshes run when a
// panel's `hidden` changes or the object inspector is created.
import { defineLocal, defineSlice, elementOf, type DocsScope } from "./scope";

export type PropertiesTabKey = "paragraph" | "table" | "picture";

export const PROPERTIES_TABS: readonly PropertiesTabKey[] = Object.freeze(["paragraph", "table", "picture"]);

/** One panel's strip as it renders: whether it shows at all, and each tab's `hidden` and `aria-selected`. */
export interface PropertiesStripView {
  hidden: boolean;
  tabs: Readonly<Record<PropertiesTabKey, { hidden: boolean; selected: boolean }>>;
}

/** The strip under each panel's header, by the panel that holds it; null until that panel first opens. */
export const propertiesTabsSlice = defineSlice("propertiesTabs", () => ({
  strips: { paragraph: null, table: null, picture: null } as Readonly<Record<PropertiesTabKey, PropertiesStripView | null>>,
}));

/** What a tab press does, bound by `startPropertiesTabs`. */
export const propertiesTabsHooks = defineLocal("propertiesTabs", () => ({
  select: (_key: PropertiesTabKey) => {},
  step: (_owner: PropertiesTabKey, _from: PropertiesTabKey, _step: number) => {},
}));

export interface PropertiesTabsEd {
  readonly scope: DocsScope;
  readonly doc: unknown;
  readonly selection: unknown;
  readonly objectSelection: unknown;
  readonly paragraphPropertiesPanel: HTMLElement | null | undefined;
  readonly tablePropertiesPanel: HTMLElement | null | undefined;
  toggleParagraphProperties?(open: boolean): unknown;
  toggleTableProperties?(open: boolean): unknown;
  toggleObjectInspector?(open: boolean): unknown;
}

interface PropertiesTab {
  key: PropertiesTabKey;
  panel: () => HTMLElement | null | undefined;
  available: () => boolean;
  open: () => unknown;
  close: () => unknown;
}

function sameStrip(a: PropertiesStripView | null, b: PropertiesStripView): boolean {
  if (!a || a.hidden !== b.hidden) return false;
  return PROPERTIES_TABS.every((key) => a.tabs[key].hidden === b.tabs[key].hidden && a.tabs[key].selected === b.tabs[key].selected);
}

/** Installs the strips. `ed` is the editor context (docs/177). */
export function startPropertiesTabs(ed: PropertiesTabsEd): void {
  const scope = ed.scope;
  const workarea = ed.paragraphPropertiesPanel?.parentElement ?? ed.tablePropertiesPanel?.parentElement ?? null;
  if (!workarea) return;

  const TABS: PropertiesTab[] = [
    {
      key: "paragraph",
      panel: () => ed.paragraphPropertiesPanel,
      available: () => !!ed.doc && !!ed.selection,
      open: () => ed.toggleParagraphProperties?.(true),
      close: () => ed.toggleParagraphProperties?.(false),
    },
    {
      key: "table",
      panel: () => ed.tablePropertiesPanel,
      available: () => {
        const tab = elementOf<HTMLButtonElement>(scope, "ribbonTab:table");
        return !!tab && !tab.disabled && tab.getAttribute("aria-disabled") !== "true";
      },
      open: () => ed.toggleTableProperties?.(true),
      close: () => ed.toggleTableProperties?.(false),
    },
    {
      key: "picture",
      panel: () => elementOf(scope, "objectInspector"),
      available: () => !!ed.objectSelection,
      open: () => ed.toggleObjectInspector?.(true),
      close: () => ed.toggleObjectInspector?.(false),
    },
  ];

  function select(target: PropertiesTab): void {
    for (const tab of TABS) if (tab !== target && tab.panel() && !tab.panel()!.hidden) tab.close();
    target.open();
    queueMicrotask(refresh);
  }

  const hooks = propertiesTabsHooks(scope);
  hooks.select = (key) => select(TABS.find((x) => x.key === key)!);
  hooks.step = (owner, from, step) => {
    const strip = propertiesTabsSlice.get(scope).strips[owner];
    if (!strip) return;
    const shown = PROPERTIES_TABS.filter((key) => !strip.tabs[key].hidden);
    const i = shown.indexOf(from);
    if (shown.length < 2) return;
    const next = shown[(i + step + shown.length) % shown.length];
    select(TABS.find((x) => x.key === next)!);
    queueMicrotask(() => {
      elementOf(scope, `propertiesTab:${next}:${next}`)?.focus();
    });
  };

  function refresh(): void {
    for (const owner of TABS) {
      const panel = owner.panel();
      if (!panel || panel.hidden) continue;
      let shown = 0;
      const tabs = {} as Record<PropertiesTabKey, { hidden: boolean; selected: boolean }>;
      for (const tab of TABS) {
        const on = tab === owner;
        const visible = on || tab.available();
        if (visible) shown += 1;
        tabs[tab.key] = { hidden: !visible, selected: on };
      }
      const view: PropertiesStripView = { hidden: shown < 2, tabs };
      // Written only when they change: this runs from a MutationObserver that
      // watches `hidden`, and re-setting an attribute to its own value still
      // queues a record, which would loop.
      if (sameStrip(propertiesTabsSlice.get(scope).strips[owner.key], view)) continue;
      propertiesTabsSlice.set(scope, (state) => ({ strips: { ...state.strips, [owner.key]: view } }));
    }
  }

  new MutationObserver(refresh).observe(workarea, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["hidden"],
  });
  refresh();
}
