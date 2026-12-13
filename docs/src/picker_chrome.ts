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
import { Fragment, jsx, jsxs } from "react/jsx-runtime";

export interface ColorMenuSpec {
  kind: "text" | "highlight";
  active?: string;
  swatches: readonly string[];
  recents: readonly string[];
  colorOf: (value: string) => string;
  labelOf: (value: string) => string;
  matches: (value: string) => boolean;
}

/** One swatch cell button. `value` is what gets applied (a hex for text, a named
 *  colour for highlight); `color` is the display hex; `active` lights it.
 *
 *  The label is both the tooltip and the accessible name, because a swatch has
 *  no text of its own and an unnamed colour button is a colour nobody can choose
 *  without a mouse and working eyes. */
export function makeSwatchCell(kind: string, value: string, color: string, label: string, active: boolean): ReactElement {
  const classes = ["swatch-cell"];
  if (active) classes.push("is-active");
  // White on white is invisible, so the cell carries its own border instead.
  if (color.toLowerCase() === "#ffffff") classes.push("is-light");
  return jsx(
    "button",
    {
      type: "button",
      className: classes.join(" "),
      style: { "--sw": color },
      title: label,
      "aria-label": label,
      [kind === "text" ? "data-color" : "data-highlight"]: value,
    },
    value,
  );
}

/** A grid of swatch cells, grouped so a screen reader announces them as one set. */
export function makeSwatchGrid(cells: Iterable<ReactElement>): ReactElement {
  return jsx("div", { className: "swatch-grid", role: "group", children: [...cells] });
}

/** A section heading inside a picker menu ("Standard colors", "Recent"). */
export function makeMenuHeading(text: string, key?: string): ReactElement {
  return jsx("div", { className: "menu-heading", children: text }, key);
}

/**
 * (Re)builds a colour picker menu: the reset row, the standard swatches, the
 * recently-used row, and (for text) "More colours…".
 *
 * Everything that varies is an argument — which swatches, which one is active,
 * what the recents are, and how to turn a stored value into a colour and a label
 * — so the only thing left here is the SHAPE of the menu. That is what makes it
 * the same shape for text and for highlight, which is the whole reason the two
 * pickers read alike, and it is checkable without a browser.
 *
 * Complexity: O(swatches + recents).
 *
 * @param {{kind: "text"|"highlight", active: string, swatches: Array, recents: string[],
 *   colorOf: (value: string) => string, labelOf: (value: string) => string,
 *   matches: (value: string) => boolean}} spec
 * @returns the menu's content, for the popover that renders it
 */
export function renderColorMenu({ kind, swatches, recents, colorOf, labelOf, matches }: ColorMenuSpec): ReactElement {
  const isText = kind === "text";
  const parts: ReactElement[] = [];
  // Automatic (text) / No colour (highlight) — the reset entry.
  parts.push(
    isText
      ? jsxs("button", { type: "button", className: "color-row-action", "data-auto": "1", children: [jsx("span", { className: "color-chip", style: { "--sw": "#000000" } }), jsx("span", { children: "Automatic" })] }, "reset")
      : jsxs("button", { type: "button", className: "color-row-action", "data-highlight": "none", children: [jsx("span", { className: "color-chip color-chip-none" }), jsx("span", { children: "No color" })] }, "reset"),
  );
  parts.push(makeMenuHeading(isText ? "Standard colors" : "Highlight colors", "standard-heading"));
  parts.push(jsx(Fragment, { children: makeSwatchGrid(swatches.map((v) => makeSwatchCell(kind, v, colorOf(v), labelOf(v), matches(v)))) }, "standard"));
  if (recents.length) {
    parts.push(makeMenuHeading("Recent", "recent-heading"));
    parts.push(jsx(Fragment, { children: makeSwatchGrid(recents.map((v) => makeSwatchCell(kind, v, colorOf(v), labelOf(v), matches(v)))) }, "recent"));
  }
  if (isText) {
    parts.push(
      jsxs("button", { type: "button", className: "color-row-action color-more", "data-more": "1", children: [jsx("span", { className: "ms", "aria-hidden": "true", children: "colorize" }), jsx("span", { children: "More colors…" })] }, "more"),
    );
  }
  return jsx(Fragment, { children: parts });
}

/** One row of the underline-style radio group, drawn in the style it applies —
 *  the same reason the Styles list draws each row in its own style: the point of
 *  opening the menu is to SEE the difference between a dotted and a dashed rule. */
export function makeUnderlineStyleOption(style: string, label: string): ReactElement {
  return jsxs("button", {
    type: "button",
    className: "color-row-action underline-style-option",
    "data-underline-style": style,
    children: [jsx("span", { className: `underline-style-preview underline-style-${style}`, children: style === "none" ? "ab" : "Sample" }), label],
  });
}
