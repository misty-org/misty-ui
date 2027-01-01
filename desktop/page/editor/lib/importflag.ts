// SPDX-License-Identifier: Apache-2.0

import { createStore } from "./store";

export type ImportFormat = "md" | "html" | "csv" | "drawio" | "excalidraw" | "xlsx" | "ods";
/** Diagram files: converted by the app, after a dry-run report. */
export const DIAGRAM_FORMATS: ImportFormat[] = ["drawio", "excalidraw"];
/** Spreadsheet files: converted by the app into a Spreadsheet block. */
export const SHEET_FORMATS: ImportFormat[] = ["xlsx", "ods"];

export const importStore = createStore<{ formats: ImportFormat[] }>({ formats: [] });
export const importOpenStore = createStore(0);
export const openImport = () => importOpenStore.set(importOpenStore.get() + 1);
