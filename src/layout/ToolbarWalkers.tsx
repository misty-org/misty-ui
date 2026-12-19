import { useEffect, useRef, useState } from "react";
import { BotIcon } from "../icons/BotIcon";
import { Mark } from "../icons/Mark";
import {
  nextMove,
  startingMove,
  stepWalker,
  walkerSize,
  type WalkerState,
} from "./toolbar_walkers";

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
    const sprites = [...host.querySelectorAll<HTMLElement>("[data-walker]")].map((node, index) => {
      const span = Math.max(0, region.right - region.left - walkerSize);
      const state: WalkerState = {
        x: region.left + ((index + 0.5) / marks.length) * span,
        y: 0,
        vy: 0,
        dir: index % 2 ? 1 : -1,
        move: startingMove(Math.random),
      };
      return { node, body: node.firstElementChild as HTMLElement, state };
    });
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
      for (const sprite of sprites) {
        const { pose, done } = stepWalker(sprite.state, dt, region.left, region.right);
        sprite.node.style.transform = `translate3d(${sprite.state.x.toFixed(1)}px, ${(-pose.lift).toFixed(1)}px, 0)`;
        sprite.body.style.transform = `rotate(${pose.rot.toFixed(1)}deg) scale(${pose.sx.toFixed(3)}, ${pose.sy.toFixed(3)})`;
        if (done) {
          if (Math.random() < 0.5) sprite.state.dir = Math.random() < 0.5 ? 1 : -1;
          sprite.state.move = nextMove(sprite.state.dir, Math.random);
        }
      }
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
      {marks.map((id) => (
        <span key={id} data-walker="">
          <span data-walker-body="">
            {id.startsWith("bot:") ? (
              (() => {
                const [, seed = id, variant] = id.split(":");
                return (
                  <BotIcon
                    state="idle"
                    seed={seed}
                    variant={variant || undefined}
                    size={walkerSize + 4}
                  />
                );
              })()
            ) : (
              <Mark of={id} size={walkerSize} aria-hidden />
            )}
          </span>
        </span>
      ))}
    </div>
  );
}
