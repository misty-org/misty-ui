import { useState } from "react";
import { createUiMemory } from "../../lib/ui_memory";

type View = "grid" | "list";

/**
 * What a person chose for a collection whose caller passed a `remember` key: its view, its
 * header sort, its columns and their widths. Kept for this device (see setUiStorage).
 */
export type CollectionMemory = {
  view?: View;
  /** `scope` is the table's shape and menu order it was picked under; elsewhere it doesn't apply. */
  tableSort?: { key: string; descending: boolean; scope: string };
  /** The widths, in pixels, the person dragged the table's columns to, by column key. */
  widths?: Record<string, number>;
  /** The keys of the columns the person shows after the name, in their order. */
  columns?: string[];
};

const record = (value: unknown) =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;

export const collectionMemory = createUiMemory<CollectionMemory>({
  scope: "collections",
  normalize: (stored) => {
    const saved = record(stored);
    if (!saved) return undefined;
    const entry: CollectionMemory = {};
    if (saved.view === "grid" || saved.view === "list") entry.view = saved.view;
    const tableSort = record(saved.tableSort);
    if (tableSort && typeof tableSort.key === "string" && typeof tableSort.scope === "string")
      entry.tableSort = {
        key: tableSort.key,
        descending: tableSort.descending === true,
        scope: tableSort.scope,
      };
    const widths = record(saved.widths);
    if (widths) {
      const kept = Object.entries(widths).filter(
        (pair): pair is [string, number] =>
          typeof pair[1] === "number" && Number.isFinite(pair[1]) && pair[1] > 0,
      );
      if (kept.length) entry.widths = Object.fromEntries(kept);
    }
    if (Array.isArray(saved.columns))
      entry.columns = [
        ...new Set(saved.columns.filter((key): key is string => typeof key === "string")),
      ];
    return entry;
  },
});

/** Changes part of one remembered collection's entry. */
export function rememberCollection(key: string, change: Partial<CollectionMemory>) {
  collectionMemory.set(key, (entry) => ({ ...entry, ...change }));
}

/**
 * A collection's grid or list view. With `remember` it is kept on this device under that key;
 * without, it lasts as long as the page.
 */
export function useCollectionView(remember: string | undefined, initial: View) {
  const [local, setLocal] = useState(initial);
  const saved = collectionMemory.useEntry(remember)?.view;
  const view = remember ? (saved ?? initial) : local;
  const setView = (next: View) =>
    remember ? rememberCollection(remember, { view: next }) : setLocal(next);
  return [view, setView] as const;
}
