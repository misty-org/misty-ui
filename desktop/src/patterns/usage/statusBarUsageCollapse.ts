/** Maximum agent chips shown directly in the status bar before folding extras into the more icon. */
export const MAX_VISIBLE_USAGE_AGENTS = 4;

/** Usage row forms, roomiest first: full chips, compact chips, one percentage each. */
export const USAGE_ROW_LEVELS = [
  { compact: false, tightestOnly: false },
  { compact: true, tightestOnly: false },
  { compact: true, tightestOnly: true },
] as const;

export type UsageRowLevel = 0 | 1 | 2;

/** Natural widths read off the hidden measuring row, which no layout choice changes. */
export type UsageRowWidths = {
  /** Room for the chips: the usage area minus the refresh and alert buttons. */
  available: number;
  chipGap: number;
  /** Optional leading unit label width (0 when chips are separated per agent). */
  unitLabelWidth?: number;
  moreChipWidth: number;
  /** Per provider, its chip width at each level. */
  chips: Record<string, readonly [number, number, number]>;
};

export type UsageChipFacts = {
  provider: string;
  urgent: boolean;
  /** Per level: the chip renders a percentage. */
  percentage: readonly [boolean, boolean, boolean];
};

export type UsageRowLayout = { level: UsageRowLevel; collapsed: string[] };

// Why: hidden measuring chips don't tick their countdowns, so a live label can run a character wider.
const STALE_LABEL_SLACK_PX = 8;

function rowWidth(
  widths: UsageRowWidths,
  chips: readonly UsageChipFacts[],
  level: UsageRowLevel,
): number {
  const items = chips.map((chip) => widths.chips[chip.provider]?.[level] ?? 0);
  const unitWidth = widths.unitLabelWidth ?? 0;
  if (unitWidth > 0 && chips.some((chip) => chip.percentage[level])) {
    items.push(unitWidth);
  }
  return (
    items.reduce((sum, width) => sum + width, 0) +
    widths.chipGap * Math.max(0, items.length - 1)
  );
}

/**
 * Splits providers into up to `maxVisible` direct chips (keeping urgent ones first)
 * and any remaining providers folded into the more icon.
 */
export function capVisibleUsageChips(
  chips: readonly UsageChipFacts[],
  maxVisible = MAX_VISIBLE_USAGE_AGENTS,
): { kept: UsageChipFacts[]; overflowed: string[] } {
  if (chips.length <= maxVisible) {
    return { kept: [...chips], overflowed: [] };
  }
  const limit = Math.max(0, maxVisible);
  const urgentSet = new Set(
    chips
      .filter((chip) => chip.urgent)
      .slice(0, limit)
      .map((chip) => chip.provider),
  );
  let remaining = limit - urgentSet.size;
  const keptSet = new Set(urgentSet);
  for (const chip of chips) {
    if (remaining <= 0) break;
    if (!keptSet.has(chip.provider)) {
      keptSet.add(chip.provider);
      remaining -= 1;
    }
  }
  const kept: UsageChipFacts[] = [];
  const overflowed: string[] = [];
  for (const chip of chips) {
    if (keptSet.has(chip.provider)) kept.push(chip);
    else overflowed.push(chip.provider);
  }
  return { kept, overflowed };
}

/** Roomiest form whose capped row fits; else one percentage each with chips folded into the more icon. */
export function chooseUsageRowLayout(
  widths: UsageRowWidths,
  chips: readonly UsageChipFacts[],
  maxVisible = MAX_VISIBLE_USAGE_AGENTS,
): UsageRowLayout {
  const { kept, overflowed } = capVisibleUsageChips(chips, maxVisible);
  const room = widths.available - STALE_LABEL_SLACK_PX;
  const moreReserved = (count: number) =>
    overflowed.length > 0
      ? widths.moreChipWidth + (count > 0 ? widths.chipGap : 0)
      : 0;

  for (const level of [0, 1, 2] as const) {
    if (rowWidth(widths, kept, level) + moreReserved(kept.length) <= room) {
      return { level, collapsed: overflowed };
    }
  }

  const extraCollapsed = pickCollapsedUsageChips(
    kept.map((chip) => ({
      provider: chip.provider,
      width: widths.chips[chip.provider]?.[2] ?? 0,
      urgent: chip.urgent,
      percentage: chip.percentage[2],
    })),
    rowWidth(widths, kept, 2) + moreReserved(kept.length) - room,
    overflowed.length > 0 ? 0 : widths.moreChipWidth,
    widths.chipGap,
    widths.unitLabelWidth ?? 0,
    overflowed.length > 0,
  );
  return { level: 2, collapsed: [...overflowed, ...extraCollapsed] };
}

/** Collapse calm chips from the roster’s end before urgent chips until the overflow and more icon fit. */
export function pickCollapsedUsageChips(
  chips: readonly {
    provider: string;
    width: number;
    urgent: boolean;
    percentage: boolean;
  }[],
  overflowPx: number,
  moreChipWidth: number,
  chipGap: number,
  unitLabelWidth = 0,
  moreAlreadyIncluded = false,
): string[] {
  if (overflowPx <= 0) {
    return [];
  }
  // When the more icon isn't already in the row, the first collapsed chip brings it (and its gap) in.
  const needed =
    overflowPx + (moreAlreadyIncluded ? 0 : moreChipWidth + chipGap);
  const dropOrder = [
    ...chips.filter((chip) => !chip.urgent).toReversed(),
    ...chips.filter((chip) => chip.urgent).toReversed(),
  ];
  const collapsed: string[] = [];
  let freed = 0;
  let remainingPercentageChips = chips.filter((chip) => chip.percentage).length;
  for (const chip of dropOrder) {
    if (freed >= needed) {
      break;
    }
    collapsed.push(chip.provider);
    freed += chip.width + chipGap;
    if (chip.percentage) {
      remainingPercentageChips -= 1;
      if (remainingPercentageChips === 0 && unitLabelWidth > 0) {
        freed += unitLabelWidth + chipGap;
      }
    }
  }
  return collapsed;
}
