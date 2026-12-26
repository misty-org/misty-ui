import type { ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Draws its children in another part of the page while they stay part of the component that owns
 * them: an editor's tools in the bar of the page around it. Draws nothing until that part is there.
 */
export function PlacedIn({ place, children }: { place: Element | null | undefined; children: ReactNode }) {
  return place ? createPortal(children, place) : null;
}
