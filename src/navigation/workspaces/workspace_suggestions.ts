// Adapted from Orca's worktree-name-suggestion and retired-name-registry.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { MARINE_CREATURE_NAMES_PRIMARY } from "./marine_creatures_primary";
import { MARINE_CREATURE_NAMES_SECONDARY } from "./marine_creatures_secondary";
const MARINE_CREATURES = [
  ...MARINE_CREATURE_NAMES_PRIMARY,
  ...MARINE_CREATURE_NAMES_SECONDARY,
];
export const normalizeSuggestedName = (name: string) =>
  name.trim().toLowerCase();
const MAX_EXHAUSTED_TIERS = 999_999;

/** Tier 1 is the bare pool name; tier N is `name-N`. */
export function creatureNameAtTier(poolName: string, tier: number): string {
  return tier === 1 ? poolName : `${poolName}-${tier}`;
}
export function clampExhaustedTiers(value: unknown): number {
  return typeof value === "number" && Number.isInteger(value) && value > 0
    ? Math.min(value, MAX_EXHAUSTED_TIERS)
    : 0;
}
function pickRandom<T>(items: readonly T[], random: () => number): T {
  return items[Math.floor(random() * items.length)]!;
}

/** Randomize unused names, then advance through suffix tiers. Include retired names: reusing a deleted workspace’s cwd can expose its agent conversation history.
 * Skip exhaustedTiers outright; compaction removed their individually listed names because they are all spent. */
export function selectSuggestedCreatureName(
  usedNames: Iterable<string>,
  random: () => number = Math.random,
  exhaustedTiers = 0,
): string {
  const used = new Set<string>();
  for (const name of usedNames) {
    used.add(normalizeSuggestedName(name));
  }

  let tier = clampExhaustedTiers(exhaustedTiers) + 1;
  while (true) {
    const available = MARINE_CREATURES.map((name) =>
      creatureNameAtTier(normalizeSuggestedName(name), tier),
    ).filter((name) => !used.has(name));
    if (available.length > 0) {
      return pickRandom(available, random);
    }
    tier += 1;
  }
}
