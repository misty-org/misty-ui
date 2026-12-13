// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { localeHooks, localeSlice } from "../src/locale_boot";
import { useElementRef, useScope, useSlice } from "../src/scope";

/** Settings' interface language `<select>` (`editor.html`'s `#languageSelect`), its options and value from
 *  `localeSlice` (`locale_boot.ts`). Every language names itself. */
export function LanguagePicker() {
  const scope = useScope();
  const options = useSlice(localeSlice, (s) => s.pickerOptions);
  const value = useSlice(localeSlice, (s) => s.pickerValue);
  return (
    <select ref={useElementRef<HTMLSelectElement>("languageSelect")} id="languageSelect" className="dialog-select" aria-describedby="languageNote" value={value} onChange={(e) => localeHooks(scope).choose?.(e.currentTarget.value)}>
      {options.map((option) => (
        <option key={option.tag} value={option.tag} lang={option.tag || undefined}>
          {option.text}
        </option>
      ))}
    </select>
  );
}
