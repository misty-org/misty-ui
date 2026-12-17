/** Standard single-line list row. Keep the icon, label and edges on one shared inset. */
export const rowShape = "flex h-8 min-w-0 items-center gap-(--ui-row-gap) rounded-md px-(--ui-icon-inset)";

/** A label that may wrap starts at the same height and grows with the text. */
export const rowShapeWrap = "flex min-h-8 min-w-0 items-center gap-(--ui-row-gap) rounded-md px-(--ui-icon-inset) py-1";

/** Keep faces and glyphs on the same baseline in navigation, including nested rows. */
export const rowShapeNav = "flex h-(--ui-nav-height) min-w-0 items-center gap-(--ui-row-gap) rounded-md px-(--ui-icon-inset)";
export const rowShapeFace = rowShapeNav;

/** A row that includes a description needs room for two lines. */
export const rowShapeTwoLine = "flex min-h-12 min-w-0 items-center gap-(--ui-row-gap) rounded-md px-(--ui-icon-inset) py-1.5";
