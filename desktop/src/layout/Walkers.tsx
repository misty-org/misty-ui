import { useEffect, useRef, useState } from "react";
import { cn } from "../classNames";
import { walkerSize } from "@misty-ui/shared/layout/toolbarWalkers";
import { WalkerSprites, walkCrew } from "./WalkerSprites";

export type WalkersProps = {
  /** Who walks: `engine:<id>` for an agent's mark and `bot:<seed>[:variant]` for a bot. */
  ids: readonly string[];
  /** Layout only. */
  className?: string;
};

/**
 * Agents and bots walking along a line, with the same steps as the ones in the toolbar. Give the
 * line itself with a hairline under it. They are decoration, so screen readers skip them; they stop
 * while the window is hidden and aren't drawn with Reduce Motion on.
 *
 * ```tsx
 * <Walkers ids={["engine:claude", "bot:triage"]} className="border-b border-charcoal-border" />
 * ```
 */
export function Walkers({ ids, className }: WalkersProps) {
  const layer = useRef<HTMLDivElement>(null);
  const [still] = useState(
    () =>
      typeof window !== "undefined" &&
      !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  );
  const crew = ids.join(",");

  useEffect(() => {
    const host = layer.current;
    if (!host || still || !crew) return;
    const walk = walkCrew(host, () => {
      const right = host.clientWidth;
      return right < walkerSize * 3 ? null : { left: 0, right };
    });
    const resized = new ResizeObserver(walk.look);
    resized.observe(host);
    return () => {
      walk.stop();
      resized.disconnect();
    };
  }, [still, crew]);

  return (
    <div ref={layer} aria-hidden="true" data-walkers="" className={cn("w-full", className)}>
      {still ? null : <WalkerSprites ids={ids} />}
    </div>
  );
}
