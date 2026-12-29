/** Initial fallback until the rail measures its CSS width. */
export const APP_RAIL_SLOT_PX = 52;
/** The room between the Space's tray and the person's own places. */
export const APP_RAIL_GAP_PX = 9;
/** The room over the Space's tray. */
export const APP_RAIL_TRAY_PX = 6;

/** Whole slots that fit in the toolbar's content height (padding already excluded). */
export function appRailSlotCapacity(contentHeightPx: number, slotPx = APP_RAIL_SLOT_PX): number {
  return Math.max(0, Math.floor(contentHeightPx / slotPx));
}

export type AppRailPartition = {
  /** Destinations kept on the rail, from the top; the rest go into More in order. */
  shownDestinations: number;
  /** The "…" slot is More (folded items plus Customize) rather than Customize alone. */
  more: boolean;
};

/**
 * Fit Workspaces, the destinations, the "…" slot and the account button into `capacity` slots. The "…" slot is
 * Customize when everything fits; otherwise it becomes More (which also holds Customize) and destinations fold into it
 * from the bottom of the top group up. Workspaces, "…" and the account button always stay (the floor); the account
 * button never folds, and the rail never scrolls.
 */
export function partitionAppRail(destinationCount: number, capacity: number): AppRailPartition {
  if (1 + destinationCount + 1 + 1 <= capacity) {
    return { shownDestinations: destinationCount, more: false };
  }
  const shownDestinations = Math.min(destinationCount, Math.max(0, capacity - 3));
  // Nothing folded (no destinations to fold) keeps the slot as Customize.
  return { shownDestinations, more: shownDestinations < destinationCount };
}
