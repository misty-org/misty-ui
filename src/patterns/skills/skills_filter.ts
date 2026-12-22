// MIT © 2026 Lovecast Inc. See NOTICE.
const sourceLabels = {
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
