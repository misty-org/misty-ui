// SPDX-License-Identifier: Apache-2.0

const FIRST_TICK_BLOCKS = 1_000;

const MIN_TICK_BLOCKS = 200;
const MAX_TICK_BLOCKS = 50_000;

export interface BackgroundMeasureIo {
  extend: (blocks: number) => boolean;
  onProgress?: () => void;
  onDone?: () => void;
  schedule: (run: () => void) => unknown;
  now: () => number;
  budgetMs?: number;
}

export interface BackgroundMeasure {
  start(): void;
  stop(): void;
  tickBlocks(): number;
}

export function createBackgroundMeasure({
  extend,
  onProgress,
  onDone,
  schedule,
  now,
  budgetMs = 30,
}: BackgroundMeasureIo): BackgroundMeasure {
  let blocks = FIRST_TICK_BLOCKS;
  let running = false;
  let stopped = false;

  function tick() {
    if (stopped) return;
    const started = now();
    const complete = extend(blocks);
    const elapsed = now() - started;

    if (elapsed > 0) {
      const scaled = Math.round((blocks * budgetMs) / elapsed);
      blocks = Math.min(MAX_TICK_BLOCKS, Math.max(MIN_TICK_BLOCKS, scaled));
    } else {
      blocks = Math.min(MAX_TICK_BLOCKS, blocks * 2);
    }

    if (complete) {
      running = false;
      stopped = true;
      onDone?.();
      return;
    }
    onProgress?.();
    schedule(tick);
  }

  return {
    start() {
      if (running || stopped) return;
      running = true;
      schedule(tick);
    },
    stop() {
      running = false;
      stopped = true;
    },
    tickBlocks() {
      return blocks;
    },
  };
}

export function pageTotalLabel(total: number, estimate: number, exact: boolean): string {
  return exact ? String(total) : `~${Math.max(estimate, total)}`;
}
