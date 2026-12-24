import { useEffect, useRef, useState } from "react";
import { walkerSize } from "./toolbar_walkers";
import { WalkerSprites, moveSprite, standingSprites } from "./walker_sprites";

const controls = "button,[role=button],a,input,[data-workspace-command]";

interface Region {
  left: number;
  right: number;
  coverLeft: number;
  coverRight: number;
}

function measure(root: HTMLElement): Region {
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
  const pill = root.querySelector<HTMLElement>("[data-workspace-command]")?.getBoundingClientRect();
  return {
    left,
    right,
    coverLeft: pill ? pill.left - box.left : 0,
    coverRight: pill ? pill.right - box.left : 0,
  };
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
    let region = measure(root);
    const sprites = standingSprites(host, region.left, region.right);
    let last = performance.now();
    let measured = -Infinity;
    let frame = 0;
    let retry = 0;
    const tick = (now: number) => {
      // Decorative motion doesn't need a full refresh-rate redraw on ProMotion displays.
      if (now - last < 1000 / 30 - 1 && measured !== -Infinity) {
        frame = window.requestAnimationFrame(tick);
        return;
      }
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      if (now - measured > 600) {
        region = measure(root);
        if (region.right - region.left < walkerSize * 3) {
          host.setAttribute("data-hidden", "");
          retry = window.setTimeout(start, 600);
          return;
        }
        measured = now;
        host.removeAttribute("data-hidden");
        host.style.setProperty("--cover-left", `${region.coverLeft}px`);
        host.style.setProperty("--cover-right", `${region.coverRight}px`);
      }
      for (const sprite of sprites) moveSprite(sprite, dt, region.left, region.right);
      frame = window.requestAnimationFrame(tick);
    };
    function stop() {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(retry);
      // Let WebKit release the masked layer and the promoted sprite surfaces.
      host?.setAttribute("data-hidden", "");
    }
    function start() {
      stop();
      if (document.hidden) return;
      last = performance.now();
      measured = -Infinity;
      frame = window.requestAnimationFrame(tick);
    }
    start();
    document.addEventListener("visibilitychange", start);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", start);
    };
  }, [still, crew, marks.length]);

  if (still || !marks.length) return null;
  return (
    <div ref={layer} aria-hidden="true" data-toolbar-walkers="">
      <WalkerSprites ids={marks} />
    </div>
  );
}
