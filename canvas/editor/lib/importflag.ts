// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// docs/23 FC-10, prototype Import.dc.html: "Import…" in the slash menu and the "…" menu.
// Tiny and in the initial bundle; the dialog itself is a lazy chunk (components/ImportInto).
import { createStore } from "./store";

export type ImportFormat = "md" | "html" | "csv" | "drawio" | "excalidraw" | "xlsx" | "ods";
/** Diagram files (DGM-15): converted by the app, after a dry-run report. */
export const DIAGRAM_FORMATS: ImportFormat[] = ["drawio", "excalidraw"];
/** Spreadsheet files (SHEET-08): converted by the app into a Spreadsheet block. */
export const SHEET_FORMATS: ImportFormat[] = ["xlsx", "ods"];

export const importStore = createStore<{ formats: ImportFormat[] }>({ formats: [] });
/** Bumped to open the import dialog. */
export const importOpenStore = createStore(0);
export const openImport = () => importOpenStore.set(importOpenStore.get() + 1);
