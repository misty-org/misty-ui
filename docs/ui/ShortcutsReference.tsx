// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { shortcutsReferenceSlice } from "../src/shortcuts_reference";
import { useSlice } from "../src/scope";

/** The keyboard-shortcut reference's sections, from `shortcutsReferenceSlice` (`shortcuts_reference.ts`). */
export function ShortcutsReference() {
  const groups = useSlice(shortcutsReferenceSlice, (state) => state.groups);
  return (
    <>
      {groups.map(([group, rows]) => (
        <section key={group} className="shortcuts-group">
          <h3>{group}</h3>
          {rows.map((row, at) => (
            <div key={at} className="shortcuts-row">
              <span>{row.label}</span>
              <span className="shortcuts-keys">{row.keys}</span>
            </div>
          ))}
        </section>
      ))}
    </>
  );
}
