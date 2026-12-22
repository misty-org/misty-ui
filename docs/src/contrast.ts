// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
/** WCAG relative luminance and contrast, and the one rule for "may this colour
 *  be painted as text here".
 *
 *  This exists because the Styles gallery draws each card's label in the style it
 *  represents, colour included — Word's behaviour — but Word's gallery sits on a
 *  permanently light background and ours follows the theme. A document's own
 *  colours are absolute: Word's built-in Heading 1 is #2F5496, and painting that
 *  onto dark chrome gives roughly 1.7:1, i.e. an invisible label. The document is
 *  not wrong and neither is the theme; the pairing is, and only the pairing can
 *  be judged.
 *
 *  Kept as pure arithmetic in its own module so it can be unit-tested directly.
 *  The DOM half — resolving a CSS colour string to bytes — belongs to the caller,
 *  because only the caller knows what is actually behind the text. */

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export interface Rgba extends Rgb {
  a?: number;
}

export interface OpaqueRgba extends Rgb {
  a: number;
}

/** WCAG 2.1 relative luminance of an 8-bit sRGB colour. */
export function relativeLuminance({ r, g, b }: Rgb): number {
  const channel = (value: number) => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG contrast ratio between two opaque colours, 1:1 to 21:1. Symmetric. */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Composites a possibly-translucent colour over an opaque one. */
export function composite(fg: Rgba, bg: Rgb): OpaqueRgba {
  const a = fg.a === undefined ? 1 : fg.a;
  return {
    r: fg.r * a + bg.r * (1 - a),
    g: fg.g * a + bg.g * (1 - a),
    b: fg.b * a + bg.b * (1 - a),
    a: 1,
  };
}

/** The floor a style preview colour has to clear to be used as authored.
 *
 *  Deliberately below the 4.5:1 body-text floor. A gallery card is a 30px
 *  decorative preview of a style, not prose, and holding it to the prose bar
 *  would discard nearly every authored colour on a dark theme — which throws away
 *  the preview this feature exists to give. 3:1 is WCAG's own large-text and
 *  non-text-contrast floor: enough that the label is unmistakably readable, loose
 *  enough that a mid-tone brand colour still previews as itself. */
export const PREVIEW_CONTRAST_FLOOR = 3;

/** Whether `ink` may be painted on `background` for a style preview.
 *
 *  The answer is a plain boolean rather than a "corrected" colour on purpose.
 *  Nudging a document's colour until it passes produces a preview that is a lie
 *  about the style — a heading previewed in a blue the document does not contain.
 *  Falling back to the theme's own ink at least says "this style's colour is not
 *  shown", which is honest, and the weight, size, slant and family previews all
 *  still carry the style's identity. */
export function previewInkIsLegible(ink: Rgba | null | undefined, background: Rgb | null | undefined): boolean {
  if (!ink || !background) return false;
  return contrastRatio(composite(ink, background), background) >= PREVIEW_CONTRAST_FLOOR;
}

// ---- The palette contract, shared ------------------------------------------
// `docs/126` phase 3 lets a HOST supply the palette, and "any host theme must
// still pass the contrast sweep" is the phase's own condition. That check is the
// one `tests/style_tokens.test.mjs` already performs on our palette — which
// role is text, which is an edge, and what each has to clear — so the tables
// move here rather than being written a second time for the host's palette. Two
// tables saying which token is text is exactly the `shortcut:`-labels drift
// (`109` UX-006) in a new costume, and this repository already carries FIVE
// copies of the WCAG arithmetic (`tests/e2e/contrast-audit.mjs` says so in its
// own header); this adds none and gives two callers one.
//
// Still pure arithmetic and pure data: the generator reads it in node, the
// stylesheet guard reads it in node, and the editor reads the two functions
// above in a browser.

// NOT in the table, and stated rather than left as an omission — absence from a
// list is an overstatement by omission (`docs/99` §9.3):
//
//   * `--accent-soft` (13% towards transparent) and `--accent-line` (42%) are
//     TINTS. Measured, `--accent-line` sits at 1.97:1 on the light surface and
//     1.39:1 on dark. Holding them to SC 1.4.11 would red the palette we ship,
//     and greening that by loosening the floor is exactly the "inflate a
//     tolerance" move this repository forbids. The honest reading is that 1.4.11
//     governs a boundary that is the SOLE indicator of a component or its state,
//     and neither of these is: they are a wash behind a control that also
//     carries its own border, label and `aria-pressed`. Asserting a floor for
//     them would be asserting something about the design nobody has verified.
//     If a reviewer establishes that one of them IS a sole indicator somewhere,
//     it belongs here and the palette has a real defect to fix.
//   * `--accent-strong` (82% towards `--ink`) is a hover fill, always under
//     `--accent-ink`, and moves in the same direction as the pair above it.
//   * The `--paper-*` layer is checked nowhere here because it is not a theme:
//     the sheet is white in both themes ON PURPOSE, so a host may not move it at
//     all. The white-label generator refuses those tokens outright rather than
//     measuring them (see `tools/build-brand.mjs`).
