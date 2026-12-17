// Adapted from Orca workspace-board-sheet-bounds. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { useLayoutEffect, useState, type CSSProperties } from "react";
// Follow the actual shell pane on either sidebar edge. At phone sizes Sheet
// renders its normal full-screen surface.
export function useWorkspacePanelBounds(
  maxWidth = 1294,
  edge: "sidebar" | "right" = "sidebar",
) {
  const [bounds, setBounds] = useState<CSSProperties>();
  useLayoutEffect(() => {
    const panel = document.querySelector<HTMLElement>(
      "[data-workspace-shell-content]",
    );
    if (!panel) return;
    function measure() {
      const box = panel!.getBoundingClientRect();
      if (box.width < 320 || box.height < 180) {
        setBounds(undefined);
        return;
      }
      const width = Math.min(box.width, maxWidth);
      const right =
        edge === "right" || panel!.closest('[data-shell-side="right"]');
      setBounds({
        top: box.top,
        left: right ? box.right - width : box.left,
        width,
        height: box.height,
        bottom: "auto",
      });
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(panel);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [edge, maxWidth]);
  return bounds;
}
