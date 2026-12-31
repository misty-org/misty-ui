import { useEffect, useRef, useState } from "react";
import { IndicatorDot } from "../display/IndicatorDot";
import type { BotIconState } from "../icons/BotIcon";
import { Tooltip } from "../overlays/Tooltip";
import { walkerSize } from "@misty-ui/shared/layout/toolbarWalkers";
import { WalkerSprite, walkCrew, type Edges } from "./WalkerSprites";

export interface ToolbarWalker {
  /** `bot:<seed>[:variant]`. */
  id: string;
  /** Who it is and what it does, shown while the pointer rests on it. */
  label: string;
  state: BotIconState;
}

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

/** How far apart those that wait stand. */
const slot = walkerSize + 10;

/**
 * The person's Bots, walking in the title bar. One that waits for the person stands at the start with a dot. Pointing
 * at one says who it is and what it does.
 */
export function ToolbarWalkers({ crew }: { crew: readonly ToolbarWalker[] }) {
  const layer = useRef<HTMLDivElement>(null);
  const places = useRef(new Map<string, number>());
  const [still] = useState(
    () =>
      typeof window !== "undefined" &&
      !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  );
  const walks = (state: BotIconState) => state !== "needs_you" && !still;
  const order = crew.map(({ id, state }) => `${id} ${walks(state)}`).join();

  useEffect(() => {
    const host = layer.current;
    const root = host?.parentElement;
    if (!host || !root || !order) return;
    const standing = [...host.querySelectorAll<HTMLElement>("[data-standing]")];
    const arrange = () => {
      const edges = measure(root);
      host.toggleAttribute("data-hidden", !edges);
      if (!edges) return null;
      const { left, right } = edges;
      const step = Math.min(slot, (right - left) / Math.max(1, standing.length));
      standing.forEach((node, index) => {
        const x = left + index * step;
        places.current.set(node.dataset.walker!, x);
        node.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
      });
      const free = left + standing.length * step;
      return right - free < walkerSize * 3 ? edges : { left: free, right };
    };
    const walk =
      standing.length < host.childElementCount ? walkCrew(host, arrange, places.current) : undefined;
    if (!walk) arrange();
    const resized = new ResizeObserver(walk?.look ?? arrange);
    for (const item of [root, ...root.children]) if (item !== host) resized.observe(item);
    return () => {
      walk?.stop();
      resized.disconnect();
    };
  }, [order]);

  if (!crew.length) return null;
  return (
    <div ref={layer} aria-hidden="true" data-toolbar-walkers="">
      {crew.map(({ id, label, state }) => (
        <Tooltip key={id} content={label} side="bottom">
          <span data-walker={id} data-standing={walks(state) ? undefined : ""}>
            <WalkerSprite id={id} state={walks(state) ? undefined : state} />
            {state === "needs_you" ? (
              <IndicatorDot state="waiting" className="absolute -top-0.5 -right-0.5" />
            ) : null}
          </span>
        </Tooltip>
      ))}
    </div>
  );
}
