import { BotIcon } from "../icons/BotIcon";
import { Mark } from "../icons/Mark";
import {
  nextMove,
  startingMove,
  stepWalker,
  walkerSize,
  type WalkerState,
} from "./toolbar_walkers";
import "./walkers.css";

interface Sprite {
  node: HTMLElement;
  body: HTMLElement;
  state: WalkerState;
}

/** The drawn crew: `engine:<id>` marks and `bot:<seed>[:variant]` bots, each ready to be moved. */
export function WalkerSprites({ ids }: { ids: readonly string[] }) {
  return ids.map((id) => {
    const [kind, seed = id, variant] = id.split(":");
    return (
      <span key={id} data-walker="">
        <span data-walker-body="">
          {kind === "bot" ? (
            <BotIcon
              state="idle"
              seed={seed}
              variant={variant || undefined}
              size={walkerSize + 4}
            />
          ) : (
            <Mark of={id} size={walkerSize} aria-hidden />
          )}
        </span>
      </span>
    );
  });
}

/** The crew drawn in `host`, standing evenly between two edges. */
export function standingSprites(host: HTMLElement, left: number, right: number): Sprite[] {
  const span = Math.max(0, right - left - walkerSize);
  return [...host.querySelectorAll<HTMLElement>("[data-walker]")].map((node, index, all) => ({
    node,
    body: node.firstElementChild as HTMLElement,
    state: {
      x: left + ((index + 0.5) / all.length) * span,
      y: 0,
      vy: 0,
      dir: index % 2 ? 1 : -1,
      move: startingMove(Math.random),
    },
  }));
}

/** Moves one of the crew on by `dt` seconds and picks its next move when this one ends. */
export function moveSprite({ node, body, state }: Sprite, dt: number, left: number, right: number) {
  const { pose, done } = stepWalker(state, dt, left, right);
  node.style.transform = `translate3d(${state.x.toFixed(1)}px, ${(-pose.lift).toFixed(1)}px, 0)`;
  body.style.transform = `rotate(${pose.rot.toFixed(1)}deg) scale(${pose.sx.toFixed(3)}, ${pose.sy.toFixed(3)})`;
  if (!done) return;
  if (Math.random() < 0.5) state.dir = Math.random() < 0.5 ? 1 : -1;
  state.move = nextMove(state.dir, Math.random);
}
