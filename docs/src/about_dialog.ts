// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// About (HF: "which build am I on?").
//
// Extracted from `main.js` (`109` HF-085). There was no About anywhere in the
// product: no version, no licence, no way for someone reporting a bug to say
// which build they were on. The version comes from the engine's own
// `engineVersion()`, compiled from its crate manifest, so it cannot drift from
// what actually shipped.

import { defineModal } from "./modal";
import { currentScope, defineSlice, elementOf } from "./scope";

export interface AboutToggle {
  (open: boolean): void;
  stampVersion: () => void;
}

/** What the About dialog shows: the engine's version, or null until it is first stamped. */
export const aboutSlice = defineSlice("about", () => ({ version: null as string | null }));

/**
 * Wires the About dialog and returns its toggle.
 *
 * @param {() => string} engineVersion the engine's own version getter.
 * @param {() => Element} fallbackFocus where focus goes when the dialog closes
 *        and the thing that opened it is gone.
 * @returns {(open: boolean) => void}
 */
export function createAboutDialog(
  engineVersion: () => string,
  fallbackFocus: () => (Element & HTMLOrSVGElement) | null | undefined,
): AboutToggle {
  const scope = currentScope();
  const modal = defineModal("about", { initialFocus: () => elementOf(scope, "aboutClose"), fallbackFocus }, scope);

  /** Stamps the engine version into the panel. Shared with the File page's
   *  About PANE, which shows the same element without opening the dialog. */
  const stampVersion = () => {
    // The engine may not have booted yet — About is a `noDoc` command, so it
    // is reachable from the very first frame. Say so rather than printing a
    // placeholder that reads like a version.
    let version = "";
    try {
      version = engineVersion();
    } catch {
      version = "";
    }
    aboutSlice.set(scope, { version: version || "not loaded yet" });
  };

  const toggle = ((open: boolean) => {
    if (!open) {
      modal.close();
      return;
    }
    stampVersion();
    modal.open();
  }) as AboutToggle;

  // The stamp comes back too: the File page's About PANE shows this same
  // element without opening the dialog, and an About that says "not loaded
  // yet" forever would be worse than no pane.
  toggle.stampVersion = stampVersion;
  return toggle;
}
