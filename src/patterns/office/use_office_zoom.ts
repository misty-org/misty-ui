import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

const closest = 1.4;
const farthest = 0.3;
/** Below this a name is too small to read. */
export const farZoom = 0.62;

/**
 * Pinching, or scrolling with the zoom key held, brings the office closer or farther. What is under the
 * pointer stays there.
 */
export function useOfficeZoom(scroller: RefObject<HTMLDivElement | null>, start = 1) {
  const [zoom, setZoom] = useState(start);
  const now = useRef(zoom);
  const hold = useRef<{ x: number; y: number; left: number; top: number } | null>(null);

  useEffect(() => {
    const node = scroller.current;
    if (!node) return;
    const turn = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      event.stopPropagation();
      const before = now.current;
      const next = Math.min(closest, Math.max(farthest, before * Math.exp(-event.deltaY / 240)));
      if (next === before) return;
      const box = node.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      const ratio = next / before;
      const from = hold.current ?? { x, y, left: node.scrollLeft, top: node.scrollTop };
      hold.current = { x, y, left: (from.left + x) * ratio - x, top: (from.top + y) * ratio - y };
      now.current = next;
      setZoom(next);
    };
    node.addEventListener("wheel", turn, { passive: false });
    return () => node.removeEventListener("wheel", turn);
  }, [scroller]);

  useLayoutEffect(() => {
    const at = hold.current;
    hold.current = null;
    if (at) scroller.current?.scrollTo(at.left, at.top);
  }, [scroller, zoom]);

  return zoom;
}
