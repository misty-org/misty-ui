// SPDX-License-Identifier: Apache-2.0

// Pure O(1) enablement and reason predicates for document commands.

import { t } from "./i18n";

export interface SurfaceCommandEntry {
  requires?: string;
  reason?: string;
}

export interface SurfaceCommandState {
  hasDoc: boolean;
  objectSelected: boolean;
  hasCaret: boolean;
  inRunningStory: boolean;
  staleCaptions: number;
  tocFields: number;
  onTocEntry: boolean;
  inControl?: boolean;
}

export function surfaceCommandEnabled(entry: SurfaceCommandEntry, state: SurfaceCommandState): boolean {
  if (entry.requires === "missing") return false;
  if (!state.hasDoc) return false;
  if (entry.requires === "object") return state.objectSelected;
  if (entry.requires === "bodyCaret") return state.hasCaret && !state.inRunningStory;
  if (entry.requires === "staleCaptions") return state.staleCaptions > 0;
  if (entry.requires === "tocField") return state.tocFields > 0;
  if (entry.requires === "caret") return state.hasCaret;
  if (entry.requires === "tocEntry") return state.hasCaret && state.onTocEntry;
  if (entry.requires === "control") return state.hasCaret && !!state.inControl;
  return true;
}

export function surfaceCommandReason(
  entry: SurfaceCommandEntry,
  state: Pick<SurfaceCommandState, "hasDoc" | "hasCaret">,
): string {
  if (entry.requires === "missing") return entry.reason as string;
  if (!state.hasDoc) return "Open a document first";
  if (entry.requires === "object") return "Select an image, shape or text box first";
  if (entry.requires === "staleCaptions") return t("caption.numbersAlreadyRight");
  if (entry.requires === "tocField") return t("toc.noneToUpdate");
  if (entry.requires === "bodyCaret" && state.hasCaret) return t("caption.bodyOnly");
  if (entry.requires === "tocEntry") return t("toc.notAnEntry");
  if (entry.requires === "control") return t("controls.notInControl");
  if (entry.requires === "caret" || entry.requires === "bodyCaret") {
    return "Place the caret in a paragraph";
  }
  return "";
}
