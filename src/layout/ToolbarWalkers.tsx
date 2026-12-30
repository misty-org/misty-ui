import { useEffect, useRef, useState } from "react";
import { walkerSize } from "./toolbar_walkers";
import { WalkerSprites, walkCrew, type Edges } from "./walker_sprites";

const controls = "button,[role=button],a,input";

/** The free part of the bar, or nothing when it is too narrow to walk in. */
function measure(root: HTMLElement): Edges | null {
  const box = root.getBoundingClientRect();
  const head = root.querySelector<HTMLElement>(".misty-sidebar-head");
  const tray = root.lastElementChild;
  let left = 8;
  head?.querySelectorAll<HTMLElement>(controls).forEach((item) => {
    left = Math.max(left, item.getBoundingClientRect().right - box.left + 8);
  });
  let right = box.width - 8;
  tray?.querySelectorAll<HTMLElement>(controls).forEach((item) => {
    const rect = item.getBoundingClientRect();
    if (rect.width > 0) right = Math.min(right, rect.left - box.left - 8);
  });
  return right - left < walkerSize * 3 ? null : { left, right };
}

export function ToolbarWalkers({ marks }: { marks: readonly string[] }) {
  const layer = useRef<HTMLDivElement>(null);
  const [still] = useState(
    () =>
      typeof window !== "undefined" &&
      !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  );
  const crew = marks.join(",");

  useEffect(() => {
    const host = layer.current;
    const root = host?.parentElement;
    if (!host || !root || still || !crew) return;
    const walk = walkCrew(host, () => {
      const edges = measure(root);
      host.toggleAttribute("data-hidden", !edges);
      return edges;
    });
    const resized = new ResizeObserver(walk.look);
    for (const item of [root, ...root.children]) if (item !== host) resized.observe(item);
    return () => {
      walk.stop();
      resized.disconnect();
    };
  }, [still, crew]);

  if (still || !marks.length) return null;
  return (
    <div ref={layer} aria-hidden="true" data-toolbar-walkers="">
      <WalkerSprites ids={marks} />
    </div>
  );
}
