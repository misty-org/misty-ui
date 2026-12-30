import { useSyncExternalStore } from "react";

/**
 * When figures with nothing to do may move. The window is redrawn for as long as any one of them
 * moves, however small it is, so they all move for a few seconds at the same time and then all rest.
 * The walkers (`layout/walker_sprites.tsx`) are the exception: they never stop, and cost little.
 */
const moveMs = 6_000;
const cycleMs = 51_000;

const intoCycle = () => Date.now() % cycleMs;

const idleMoves = () => intoCycle() < moveMs;
/** Milliseconds until they move again. */
const untilIdleMoves = () => cycleMs - intoCycle();

const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;

function waitForChange() {
  timer = setTimeout(
    () => {
      waitForChange();
      for (const listener of listeners) listener();
    },
    idleMoves() ? moveMs - intoCycle() : untilIdleMoves(),
  );
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) waitForChange();
  return () => {
    listeners.delete(listener);
    if (!listeners.size) clearTimeout(timer);
  };
}

const always = () => () => undefined;

/** Whether an idle figure moves right now. Nothing is watched while `idle` is false. */
export function useIdleMoves(idle: boolean): boolean {
  return useSyncExternalStore(idle ? subscribe : always, idleMoves, () => false);
}
