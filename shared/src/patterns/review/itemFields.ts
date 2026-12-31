// Labels and assignees of an issue or a pull request, as its provider lists them.
export type ItemField = "labels" | "assignees";
export type FieldEntry = { id: number; name: string };
export interface ItemFieldPage {
  viewer: FieldEntry;
  selected: FieldEntry[];
  revision: string;
  candidates: FieldEntry[];
  hasMore: boolean;
}
export interface ItemFieldChange {
  viewer: FieldEntry;
  field: ItemField;
  revision: string;
  page: number;
  action: "add" | "remove";
  expected: FieldEntry[];
  value: FieldEntry;
}

/** The pages of choices read so far, without what is already set. */
export type ItemFieldCatalog = Omit<ItemFieldPage, "candidates"> & {
  page: number;
  candidates: { value: FieldEntry; page: number }[];
};
/** Adds a page to what was read before it. Throws when the item changed in between. */
export function extendItemFields(
  page: number,
  result: ItemFieldPage,
  previous?: ItemFieldCatalog,
): ItemFieldCatalog {
  const { viewer, revision, selected, hasMore } = result;
  if (
    previous &&
    JSON.stringify([viewer, revision, selected]) !==
      JSON.stringify([previous.viewer, previous.revision, previous.selected])
  )
    throw Error("Item changed");
  const seen = new Set(selected.map((item) => item.id));
  const names = new Set(selected.map((item) => item.name.toLowerCase()));
  const candidates = [];
  for (const row of [
    ...(previous?.candidates ?? []),
    ...result.candidates.map((value) => ({ page, value })),
  ]) {
    const name = row.value.name.toLowerCase();
    if (seen.has(row.value.id) || names.has(name)) continue;
    seen.add(row.value.id);
    names.add(name);
    candidates.push(row);
  }
  return { viewer, revision, selected, hasMore, page, candidates };
}
