// SPDX-License-Identifier: Apache-2.0

export interface ReviewAnchorEntry {
  node: string;
  start: number;
  end: number;
  itemId: string;
}

export function smallestContaining<T extends ReviewAnchorEntry>(index: Iterable<T>, node: string, offset: number): T | null {
  let best: T | null = null;
  for (const entry of index) {
    if (entry.node !== node) continue;
    if (offset < entry.start || offset > entry.end) continue;
    if (!best || entry.end - entry.start < best.end - best.start) best = entry;
  }
  return best;
}
