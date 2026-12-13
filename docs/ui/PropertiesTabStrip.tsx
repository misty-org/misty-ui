// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { PROPERTIES_TABS, propertiesTabsHooks, propertiesTabsSlice, type PropertiesTabKey } from "../src/properties_tabs";
import { useElementRef, useScope, useSlice } from "../src/scope";

const LABELS: Readonly<Record<PropertiesTabKey, string>> = {
  paragraph: "propertiesTabs.paragraph",
  table: "propertiesTabs.table",
  picture: "propertiesTabs.picture",
};

function PropertiesTab({ owner, tab, hidden, selected }: { owner: PropertiesTabKey; tab: PropertiesTabKey; hidden: boolean; selected: boolean }) {
  const { t } = useT();
  const scope = useScope();
  const ref = useElementRef<HTMLButtonElement>(`propertiesTab:${owner}:${tab}`);
  return (
    <button
      ref={ref}
      type="button"
      role="tab"
      data-properties-tab={tab}
      hidden={hidden}
      aria-selected={selected}
      tabIndex={selected ? 0 : -1}
      onClick={() => propertiesTabsHooks(scope).select(tab)}
      onKeyDown={(e) => {
        const step = ({ ArrowRight: 1, ArrowLeft: -1 } as Record<string, number | undefined>)[e.key];
        if (!step) return;
        const strip = propertiesTabsSlice.get(scope).strips[owner];
        if (!strip || PROPERTIES_TABS.filter((key) => !strip.tabs[key].hidden).length < 2) return;
        e.preventDefault();
        propertiesTabsHooks(scope).step(owner, tab, step);
      }}
    >
      {t(LABELS[tab])}
    </button>
  );
}

/** The tab strip under a properties panel's header (`properties_tabs.ts`): Paragraph, Table and Picture, from
 *  `propertiesTabsSlice`. Nothing shows until the panel first opens, as the strip was put in then. */
export function PropertiesTabStrip({ owner }: { owner: PropertiesTabKey }) {
  const strip = useSlice(propertiesTabsSlice, (s) => s.strips[owner]);
  if (!strip) return null;
  return (
    <div className="properties-tabs" role="tablist" hidden={strip.hidden}>
      {PROPERTIES_TABS.map((tab) => (
        <PropertiesTab key={tab} owner={owner} tab={tab} hidden={strip.tabs[tab].hidden} selected={strip.tabs[tab].selected} />
      ))}
    </div>
  );
}
