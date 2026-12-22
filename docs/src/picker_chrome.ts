// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// The DOM half of the ribbon's colour and underline pickers: the four element
// factories the text-colour menu, the highlight menu and the underline menu are
// built out of.
//
// These came out of `main.js` under the line ratchet (`module_seams`), and they
// belong out here on their own account, the same way `review_chrome.mjs`'s card
// factories do: not one of them reads a piece of application state. Each takes
// values and returns a node, so what a swatch is NAMED — the thing a screen
// reader reads, and the thing a spec has to trust — is answerable without a
// browser. The menus that decide WHICH swatches to build, and what is active,
// stay in `main.js` with the state they depend on.

import type { ReactElement } from "react";
import { jsx } from "react/jsx-runtime";

/** A section heading inside a picker menu ("Standard colors", "Recent"). */
export function makeMenuHeading(text: string, key?: string): ReactElement {
  return jsx("div", { className: "menu-heading", children: text }, key);
}
