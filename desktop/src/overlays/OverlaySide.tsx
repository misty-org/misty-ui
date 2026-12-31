import { createContext, useContext } from "react";

type OverlaySide = "top" | "right" | "bottom" | "left";
type OverlayAlign = "start" | "center" | "end";
const OverlaySideContext = createContext<OverlaySide | undefined>(undefined);
/** Docked chrome points menus, popovers and hints inward, including portals. */
export const OverlaySideProvider = OverlaySideContext.Provider;
export const useOverlaySide = () => useContext(OverlaySideContext);
export const inwardSide: Record<OverlaySide, OverlaySide> = {
  left: "right",
  right: "left",
  top: "bottom",
  bottom: "top",
};

/**
 * Popup panels that open to the side (`left` or `right`) always align their top edge flush with
 * the trigger (`align="start"`), never shifted above (`end`) or centered (`center`).
 */
export function resolveOverlayAlign(
  side: OverlaySide | undefined,
  align: OverlayAlign | undefined,
): OverlayAlign | undefined {
  return side === "left" || side === "right" ? "start" : align;
}
