// Adapted from Orca components/skills/catalog/{skills-filter,skill-agent-filter}.ts at 298e0587.
// MIT © 2026 Lovecast Inc. See NOTICE.
export const sourceLabels = {
  home: "Home",
  repo: "Workspace",
  bundled: "Bundled",
  plugin: "Plugin",
} as const;
export type SkillSourceKind = keyof typeof sourceLabels;
export interface DiscoveredSkill {
  id: string;
  name: string;
  description: string;
  sourceKind: SkillSourceKind;
  skillFilePath: string;
  updatedAt?: number;
  providers: { id: string; label: string; insert: string }[];
}

export type SkillsFilterState = {
  query: string;
  sourceKind: SkillSourceKind | "all";
  /** Owning agent id, or 'all'. Resolved from the root a skill was found in. */
  agent: string;
};

export const SKILLS_FILTER_QUERY_MAX_BYTES = 2 * 1024;

export function isSkillsFilterQueryTooLarge(
  query: string,
  maxBytes = SKILLS_FILTER_QUERY_MAX_BYTES,
): boolean {
  return (
    query.length > maxBytes ||
    new TextEncoder().encode(query).byteLength > maxBytes
  );
}

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

// Keyed by the catalog's skill objects, so each name is composed once per load, not per keystroke.
const composedSkillNames = new WeakMap<DiscoveredSkill, string>();

function composedSkillName(skill: DiscoveredSkill): string {
  let composed = composedSkillNames.get(skill);
  if (composed === undefined) {
    composed = skill.name.toLowerCase().normalize("NFC");
    composedSkillNames.set(skill, composed);
  }
  return composed;
}

export function filterSkills(
  skills: readonly DiscoveredSkill[],
  filters: SkillsFilterState,
): DiscoveredSkill[] {
  if (isSkillsFilterQueryTooLarge(filters.query)) {
    return [];
  }
  const query = normalize(filters.query);
  // Why: macOS can store a skill folder's name decomposed (NFD) while typed text is composed (NFC).
  const composedQuery = query.normalize("NFC");
  return skills.filter((skill) => {
    if (
      filters.sourceKind !== "all" &&
      skill.sourceKind !== filters.sourceKind
    ) {
      return false;
    }
    if (
      filters.agent !== "all" &&
      !skill.providers.some((provider) => provider.id === filters.agent)
    ) {
      return false;
    }
    if (!query) {
      return true;
    }
    const haystack = [
      skill.name,
      skill.description ?? "",
      // Search what the row shows: the translated source label.
      sourceLabels[skill.sourceKind],
      skill.skillFilePath,
      skill.providers.map((provider) => provider.label).join(" "),
    ]
      .join(" ")
      .toLowerCase();
    return (
      haystack.includes(query) ||
      composedSkillName(skill).includes(composedQuery)
    );
  });
}

export function countSkillsBySource(
  skills: readonly DiscoveredSkill[],
): Record<SkillSourceKind, number> {
  return skills.reduce<Record<SkillSourceKind, number>>(
    (counts, skill) => {
      counts[skill.sourceKind] += 1;
      return counts;
    },
    { home: 0, repo: 0, bundled: 0, plugin: 0 },
  );
}

export function skillAgentOptions(skills: readonly DiscoveredSkill[]) {
  const counts = new Map<
    string,
    { id: string; label: string; count: number }
  >();
  for (const skill of skills) {
    for (const { id, label } of skill.providers) {
      counts.set(id, { id, label, count: (counts.get(id)?.count ?? 0) + 1 });
    }
  }
  return [...counts.values()].sort(
    (left, right) =>
      right.count - left.count || left.label.localeCompare(right.label),
  );
}
