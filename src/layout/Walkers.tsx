import { useEffect, useRef, useState } from "react";
import { cn } from "../class_names";
import { walkerSize } from "./toolbar_walkers";
import { WalkerSprites, moveSprite, standingSprites } from "./walker_sprites";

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
    let width = host.clientWidth;
    const sprites = standingSprites(host, 0, width);
    let last = performance.now();
    let frame = 0;
    for (const sprite of sprites) moveSprite(sprite, 0, 0, width);
    const tick = (now: number) => {
      frame = window.requestAnimationFrame(tick);
      // Decorative motion doesn't need a full refresh-rate redraw on ProMotion displays.
      if (now - last < 1000 / 30 - 1) return;
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      if (width < walkerSize * 3) return;
      for (const sprite of sprites) moveSprite(sprite, dt, 0, width);
    };
    const stop = () => window.cancelAnimationFrame(frame);
    const start = () => {
      stop();
      if (document.hidden) return;
      last = performance.now();
      frame = window.requestAnimationFrame(tick);
    };
    const resized = new ResizeObserver(() => {
      width = host.clientWidth;
    });
    resized.observe(host);
    start();
    document.addEventListener("visibilitychange", start);
    return () => {
      stop();
      resized.disconnect();
      document.removeEventListener("visibilitychange", start);
    };
  }, [still, crew]);

  return (
    <div ref={layer} aria-hidden="true" data-walkers="" className={cn("w-full", className)}>
      {still ? null : <WalkerSprites ids={ids} />}
    </div>
  );
}
