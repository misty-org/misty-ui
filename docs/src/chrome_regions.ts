// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// The editing chrome a document that cannot be edited does not paint: the ribbon,
// its bands, the floating selection toolbar and the ruler.
//
// WHY BODY CLASSES AND CSS, not `element.hidden`. The editor toggles `hidden` on
// these elements as part of working — `panel.hidden = panel.dataset.panel !== name`
// on every tab change — so a region taken away by setting `hidden` comes back the
// first time the feature that owns it runs. A `display: none` rule keyed off a class
// on `<body>` survives every re-render.
//
// One thing still needs JavaScript: a ribbon TAB that is `display: none` is still in
// the roving-tabindex array `main.js` builds, so the arrow keys would walk onto an
// invisible tab and appear to stop. So a withheld band's tab is also marked `hidden`,
// which the roving filter reads. Nothing in the editor un-hides a tab.

const BANDS = Object.freeze(["file", "home", "insert", "layout", "references", "review", "view", "table"]);

/** The regions editing needs and reading does not. */
const EDITING_REGIONS: readonly string[] = Object.freeze(["ribbon", ...BANDS.map((band) => `band-${band}`), "selection", "ruler"]);

const tabId = (band: string): string => `tab${band.charAt(0).toUpperCase()}${band.slice(1)}`;

export interface ApplyRegionsIo {
  body: { classList: { toggle(name: string, force: boolean): unknown } };
  root: { getElementById(id: string): HTMLElement | null };
  editing: boolean;
  selectBand?: (band: string) => void;
}

/**
 * Shows or withholds the editing chrome. Idempotent: every region is either added or
 * removed on every call. `selectBand` is called when editing chrome is shown and no
 * band is selected. O(regions).
 */
export function applyRegions({ body, root, editing, selectBand }: ApplyRegionsIo): void {
  for (const region of EDITING_REGIONS) body.classList.toggle(`chrome-no-${region}`, !editing);
  const tabs = BANDS.map((band) => root.getElementById(tabId(band)));
  for (const tab of tabs) if (tab) tab.hidden = !editing;
  if (editing && !tabs.some((tab) => tab?.getAttribute("aria-selected") === "true")) selectBand?.("home");
}
