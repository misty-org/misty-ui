/**
 * The one shape of a list row in Misty, shared by NavRow, ListRow, TreeRow and menu rows: 36px
 * tall, 8px corners (`rounded-md`), 9px in from each side and 9px between its parts. A feature
 * never sizes, rounds or pads a row of its own; it takes this, so no two lists differ.
 */
export const rowShape = "flex h-8 min-w-0 items-center gap-2 rounded-md px-2";

/** The same row when its text may wrap to a second line: at least 36px, with 4.5px above and below. */
export const rowShapeWrap = "flex min-h-8 min-w-0 items-center gap-2 rounded-md px-2 py-1";

/**
 * A navigation row (NavRow): 40.5px tall, so a sidebar's rows of glyphs, of faces and the rows
 * nested under them all share one height. The 31.5px face has 4.5px of room above and below it.
 */
export const rowShapeNav = "flex h-9 min-w-0 items-center gap-2 rounded-md px-2";

/**
 * A navigation row that leads with a face (a person, a group, an agent): `rowShapeNav`'s 40.5px,
 * with 10px corners; its 22.5px face is centered on the glyph column and sits one gap from the label, as a glyph does.
 */
export const rowShapeFace = "flex h-9 min-w-0 items-center gap-2.5 rounded-lg px-2";

/** A row with a second, muted line under its label (ListRow's `description`): at least 54px. */
export const rowShapeTwoLine = "flex min-h-12 min-w-0 items-center gap-2 rounded-md px-2 py-1.5";
