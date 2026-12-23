import { useSyncExternalStore } from "react";
import type { CollectionBox } from "./collection_box";

/** The box being drawn over a collection to pick the items it touches. */
export function CollectionBoxLayer({ box }: { box: CollectionBox }) {
  const rect = useSyncExternalStore(box.subscribe, box.rect, () => null);
  if (!rect) return null;
  return (
    <div
      aria-hidden="true"
      data-slot="collection-box"
      style={rect}
      className="pointer-events-none absolute rounded-sm border border-charcoal-border-strong bg-control-hover"
    />
  );
}
