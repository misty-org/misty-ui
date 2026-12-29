/**
 * The single shared row geometry across every page in Misty:
 * thinnest horizontal inset (`--ui-row-inset`), gap (`--ui-row-gap`), height (`--ui-row-height`),
 * and corner radius (`--ui-row-radius`).
 */
export const rowShape =
  "flex h-(--ui-row-height) min-w-0 items-center gap-(--ui-row-gap) rounded-(--ui-row-radius) px-(--ui-row-inset)";

/** Navigation and face rows use the exact same single row geometry. */
export const rowShapeNav = rowShape;
export const rowShapeFace = rowShape;

/**
 * Multi-line rows keep the same thin horizontal inset, gap, and radius, with minimal vertical
 * breathing room when two lines or wrapped controls sit inside the row.
 */
export const rowShapeTwoLine =
  "flex min-h-(--ui-row-height) min-w-0 items-center gap-(--ui-row-gap) rounded-(--ui-row-radius) px-(--ui-row-inset) py-1";

/**
 * Shared container for grouped rows (`RowGroup`, `ListCard`, `ChoiceList`, `PropertyList grouped`).
 * Its radius (`--ui-group-radius`) is computed as `--ui-row-radius + --ui-group-inset` so every
 * nested row corner stays mathematically concentric with its container.
 */
export const rowGroupShape =
  "grid min-w-0 grid-cols-[minmax(0,1fr)] gap-0.5 rounded-(--ui-group-radius) p-(--ui-group-inset)";
