// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback, useMemo, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent } from "react";
import { rovingIndex, tabStopIndex } from "./ribbon_nav";
import { installRibbonTooltips } from "./ribbon_tooltip";
import { currentScope, defineLocal, defineSlice, elementOf, useElementRef, useScope, useSlice } from "./scope";
import { setRootClass } from "./root_state";

type RibbonItem = HTMLElement & { disabled?: boolean };

export interface RibbonTabsEd {
  renderFilePage(): unknown;
  updateRibbonOverflow(): unknown;
  readonly referenceCommands: { numbering: { refresh(): unknown } };
  readonly tocCommands: { fields: { refresh(): unknown } };
  readonly ribbonViewCollapsed: boolean;
  setRibbonCollapsed(collapsed: boolean): unknown;
  readonly filePageBody: HTMLElement | null;
  focusEditorSurface(): unknown;
  readonly ribbonBodyEl: HTMLElement | null;
  readonly ribbonOverflowBtn: HTMLElement | null;
  readonly ribbonOverflowMenu: HTMLElement | null;
}

// --- Ribbon keyboard navigation (WAI-ARIA toolbar pattern) -------------------
// The band is ONE Tab stop; Left/Right/Home/End move between its controls. It
// used to be roughly forty-five stops on Home alone, so anyone driving the
// editor from the keyboard had to walk every formatting button to get past the
// ribbon. Each `.rgroup` also becomes a named `role="group"`, taking its name
// from the caption already printed under it, so a screen reader announces
// "Font, toolbar group" instead of twenty-four anonymous button runs.

/** The controls the band navigates, in visual order.
 *
 * A composite that runs its own roving tabindex (the styles listbox, the table
 * grid picker) counts as ONE item: the band moves focus to it and its own keys
 * take over from there, which is how Word treats a gallery. The "⋯" button is
 * last when it is showing, matching where it sits.
 */
const RIBBON_ITEM_SELECTOR = "button, input, select, [tabindex]";
const RIBBON_COMPOSITE_SELECTOR =
  '[role="listbox"], [role="grid"], [role="menu"], [role="radiogroup"]';

/** The ribbon's tabs, in the strip's order. */
export const RIBBON_TABS: readonly string[] = Object.freeze(["file", "home", "insert", "layout", "references", "review", "view", "table", "chart", "headerFooter"]);

/** Which ribbon tab is selected: what the tab strip renders as `aria-selected` and its Tab stop, and each panel as
 *  `hidden`. */
export const ribbonTabsSlice = defineSlice("ribbonTabs", () => ({ selected: "home" as string | undefined }));

const ribbonTabsLocal = defineLocal("ribbonTabs", () => ({
  click: null as ((name: string, tab: HTMLButtonElement, detail: number) => void) | null,
  keydown: null as ((event: KeyboardEvent) => void) | null,
}));

/** The tab strip's side: each tab's ref, `aria-selected`, Tab stop and click, and the strip's keys. */
export function useRibbonTabs() {
  const scope = useScope();
  const selected = useSlice(ribbonTabsSlice, (state) => state.selected);
  const refs = useMemo(
    () =>
      Object.fromEntries(
        RIBBON_TABS.map((name) => [
          name,
          (element: HTMLButtonElement | null) => {
            if (element) scope.elements.set(`ribbonTab:${name}`, element);
            else scope.elements.delete(`ribbonTab:${name}`);
          },
        ]),
      ) as Record<string, (element: HTMLButtonElement | null) => void>,
    [scope],
  );
  const onClick = useCallback((event: ReactMouseEvent<HTMLButtonElement>) => {
    const tab = event.currentTarget;
    ribbonTabsLocal(scope).click?.(tab.dataset.tab ?? "", tab, event.detail);
  }, [scope]);
  const onKeyDown = useCallback((event: ReactKeyboardEvent<HTMLDivElement>) => ribbonTabsLocal(scope).keydown?.(event.nativeEvent), [scope]);
  const tab = (name: string) => ({
    ref: refs[name],
    "aria-selected": selected === name,
    tabIndex: selected === name ? 0 : -1,
    onClick,
  });
  return { tab, onKeyDown };
}

/** A ribbon panel's side: its ref and `hidden`. */
export function useRibbonPanel(name: string) {
  const hidden = useSlice(ribbonTabsSlice, (state) => state.selected !== name);
  const ref = useElementRef<HTMLDivElement>(`ribbonPanel:${name}`);
  return { ref, hidden };
}

export function installRibbonTabsWiring(ed: RibbonTabsEd) {
  const scope = currentScope();
  const ribbonTabs = RIBBON_TABS.map((name) => elementOf<HTMLButtonElement>(scope, `ribbonTab:${name}`)).filter((tab): tab is HTMLButtonElement => !!tab);
  const ribbonPanels = RIBBON_TABS.map((name) => elementOf(scope, `ribbonPanel:${name}`)).filter((panel): panel is HTMLElement => !!panel);
  const tabTable = elementOf<HTMLButtonElement>(scope, "ribbonTab:table")!;
  // The control the band hands focus back to. Remembered rather than recomputed
  // because overflow and enablement churn the item list constantly, and a band
  // that resets to its first control every time undo greys out is worse than no
  // memory at all.
  let ribbonTabStop: RibbonItem | null = null;
  // Callers earlier in this file re-publish their own Tab stops (the styles strip
  // does it on every caret move) and must be able to ask the band to re-assert
  // itself. Until the band is wired below there is nothing to re-assert, and the
  // bindings it reads do not exist yet.
  let ribbonNavReady = false;

  /** Shows the named ribbon tab's panel and marks its tab selected.
   *
   *  `file` is the one tab whose panel is a PAGE rather than a band: `body`
   *  carries `.file-page-open` while it shows, which is what lifts it over the
   *  work area (ONLYOFFICE's File tab is declared `haspanel: false` for the same
   *  reason). Its rows are rebuilt on entry, so they can never show a stale
   *  `enabled` — the shape `renderCompactToolbar` already uses. */
  function selectRibbonTab(name: string | undefined) {
    ribbonTabsSlice.set(scope, { selected: name });
    for (const t of ribbonTabs) {
      const selected = t.dataset.tab === name;
      t.setAttribute("aria-selected", String(selected));
      t.tabIndex = selected ? 0 : -1;
    }
    for (const p of ribbonPanels) p.hidden = p.dataset.panel !== name;
    setRootClass("body", "file-page-open", name === "file", scope);
    if (name === "file" && typeof ed.renderFilePage === "function") ed.renderFilePage();
    // Recompute overflow synchronously (not on a later frame) so a control is
    // already in its final inline-or-overflow location the moment the panel shows —
    // the newly shown panel reflows and the previous panel's groups are restored.
    if (typeof ed.updateRibbonOverflow === "function") ed.updateRibbonOverflow();
    // The band's single Tab stop belongs to the panel now showing, not to a
    // control that just went hidden with the previous one.
    // Where the cached stale-caption count is earned: the References tab is the only
    // route to the button, and a tab switch is a deliberate, infrequent interaction —
    // the same budget the Outline panel already spends.
    if (name === "references") { ed.referenceCommands.numbering.refresh(); ed.tocCommands.fields.refresh(); }
    ribbonTabStop = null;
    syncRibbonTabStops();
  }

  function ribbonBandItems() {
    const panel = ribbonPanels.find((p) => !p.hidden);
    if (!panel || ed.ribbonViewCollapsed) return [];
    const items: RibbonItem[] = [];
    const composites = new Set<Element>();
    for (const el of panel.querySelectorAll<RibbonItem>(RIBBON_ITEM_SELECTOR)) {
      if (el.disabled || el.hidden || el.closest("[hidden]")) continue;
      if (el.getAttribute("aria-hidden") === "true") continue;
      if (!el.offsetWidth && !el.offsetHeight) continue;
      const composite = el.closest(RIBBON_COMPOSITE_SELECTOR);
      if (composite && panel.contains(composite)) {
        if (composites.has(composite)) continue;
        composites.add(composite);
        items.push(composite.querySelector<RibbonItem>('[tabindex="0"]') || el);
        continue;
      }
      items.push(el);
    }
    if (ed.ribbonOverflowBtn && !ed.ribbonOverflowBtn.hidden) items.push(ed.ribbonOverflowBtn);
    return items;
  }

  function syncRibbonTabStops() {
    if (!ribbonNavReady) return;
    const panel = ribbonPanels.find((p) => !p.hidden);
    const items = ribbonBandItems();
    const index = tabStopIndex(items, ribbonTabStop);
    ribbonTabStop = index < 0 ? null : items[index];
    // Neutralize EVERY focusable control in the band, not just the collected
    // items: a composite runs its own roving and re-publishes an internal
    // `tabindex="0"` whenever it rebuilds, which is how the styles gallery kept
    // handing the band two extra Tab stops after this pattern was already in
    // place. One pass over everything, then one control is granted the stop.
    for (const el of panel ? panel.querySelectorAll<HTMLElement>(RIBBON_ITEM_SELECTOR) : []) {
      el.tabIndex = el === ribbonTabStop ? 0 : -1;
    }
    if (ed.ribbonOverflowBtn) {
      ed.ribbonOverflowBtn.tabIndex = ed.ribbonOverflowBtn === ribbonTabStop ? 0 : -1;
    }
  }

  const local = ribbonTabsLocal(scope);
  local.click = (name, t, detail) => {
    if (t.disabled) return;
    selectRibbonTab(name);
    // Clicking a tab while collapsed brings the ribbon back (Word behavior).
    if (ed.ribbonViewCollapsed) ed.setRibbonCollapsed(false);
    // A tab is a VIEW switch, not an editing target. Clicking one left the
    // button holding the keyboard, so the next thing typed went to the ribbon
    // and vanished — including straight after an insert that had just put the
    // caret in a new text box. Word and Docs never take the caret away for a
    // tab change. Keyboard activation (`detail === 0`, and the arrow-key
    // navigation below) deliberately keeps focus on the tab strip, because
    // there the tabs ARE the thing being operated.
    //
    // The File tab is the exception in both directions: it is a page, not a
    // band, so focus belongs INSIDE it however it was opened. Sending focus back
    // to the document would leave a full-window page showing with the caret
    // behind it — the "opens but never takes focus" defect (`109` HF-070).
    if (name === "file") {
      ed.filePageBody?.querySelector<HTMLElement>(".file-page-item:not(:disabled)")?.focus({ preventScroll: true });
    } else if (detail !== 0) {
      ed.focusEditorSurface();
    }
  };

  local.keydown = (event) => {
    if (!(event.target as Element).matches(".ribbon-tab")) return;
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    // `hidden` as well as `disabled`: a band the HOST withheld is composed away
    // (`docs/126` phase 3), and a tab at `display: none` is still in this array, so
    // without the second test the arrow keys walk onto an invisible tab, `focus()`
    // does nothing, and navigation appears to stop dead.
    const enabled = ribbonTabs.filter((tab) => !tab.disabled && !tab.hidden);
    const current = enabled.indexOf(event.target as HTMLButtonElement);
    if (current < 0 || enabled.length === 0) return;
    let next = current;
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = enabled.length - 1;
    else next = (current + (event.key === "ArrowRight" ? 1 : -1) + enabled.length) % enabled.length;
    event.preventDefault();
    enabled[next].click();
    enabled[next].focus();
  };

  function installBandNav() {
    const ribbonBodyEl = ed.ribbonBodyEl;
    if (ribbonBodyEl) {
      // Name every group from the caption already rendered under it, so the two can
      // never disagree the way a hand-written `aria-label` would.
      for (const group of ribbonPanels.flatMap((panel) => [...panel.querySelectorAll<HTMLElement>(".rgroup")])) {
        const caption = group.querySelector(".rgroup-label")?.textContent?.trim();
        if (!caption) continue;
        group.setAttribute("role", "group");
        group.setAttribute("aria-label", caption);
      }
      for (const panel of ribbonPanels) panel.setAttribute("aria-orientation", "horizontal");

      ribbonBodyEl.addEventListener("keydown", (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        const target = event.target as HTMLElement;
        if (target.closest("#ribbonOverflowMenu")) return;
        // A field wants Home/End for its own text, and a composite that runs its own
        // roving owns the arrows once focus is inside it.
        const editable =
          target.isContentEditable ||
          /^(?:INPUT|TEXTAREA|SELECT)$/.test(target.tagName);
        if (editable) return;
        const inComposite = target.closest(RIBBON_COMPOSITE_SELECTOR);
        if (inComposite && ribbonBodyEl!.contains(inComposite)) return;
        const items = ribbonBandItems();
        const next = rovingIndex(event.key, items.indexOf(target), items.length);
        if (next === null) return;
        event.preventDefault();
        ribbonTabStop = items[next];
        syncRibbonTabStops();
        items[next].focus();
      });
      // Clicking a control makes it the band's Tab stop, so returning by Tab lands
      // where the user last worked rather than back at the start of the row.
      ribbonBodyEl.addEventListener("focusin", (event) => {
        const target = event.target as HTMLElement;
        if (target.closest("#ribbonOverflowMenu")) return;
        if (ribbonBandItems().includes(target)) ribbonTabStop = target;
        syncRibbonTabStops();
      });
      ribbonNavReady = true;
      syncRibbonTabStops();
    }

    // Delayed tooltips for the icon-only ribbon controls. The behaviour, the tooltip
    // element and the title-parking rule are `ribbon_tooltip.mjs`; it reads no editor
    // state at all, which is why it could leave this file.
    const ribbonTooltips = installRibbonTooltips([ed.ribbonBodyEl, ed.ribbonOverflowMenu]);
    // Capturing, so a scroll anywhere disarms: a tooltip left floating over the place
    // a control used to be is worse than no tooltip.
    window.addEventListener("scroll", () => ribbonTooltips.disarm(), { capture: true, signal: scope.signal });
  }

  return { ribbonTabs, ribbonPanels, tabTable, selectRibbonTab, syncRibbonTabStops, installBandNav };
}
