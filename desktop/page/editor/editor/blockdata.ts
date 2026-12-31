// SPDX-License-Identifier: Apache-2.0

// The database package is heavy (views, styles, presets), so it stays out of
// the initial bundle. Everything that needs it goes through this loader.
import type * as Database from "../../database/index";

let db: Promise<typeof Database> | null = null;

// A failed load is forgotten so the next attempt fetches again (placeholder retry).
export const loadDatabase = () => (db ??= import("../../database/index").catch((e) => ((db = null), Promise.reject(e))));

export interface BlockData {
  createDatabase: typeof Database.createDatabase;
  importCsvToDatabase: typeof Database.importCsvToDatabase;
}

export async function loadBlockData(): Promise<BlockData> {
  const d = await loadDatabase();
  return { createDatabase: d.createDatabase, importCsvToDatabase: d.importCsvToDatabase };
}
