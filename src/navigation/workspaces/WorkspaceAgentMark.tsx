import { Mark } from "../../icons/Mark";

// Both terminal launchers use the same Misty marks, falling back to the CLI's initial.
const marks: Readonly<Record<string, string>> = {
  "claude-agent-teams": "engine:claude",
  opencode: "opencode",
  opencode2: "opencode",
  copilot: "copilot-color",
  kimi: "kimi",
};
export function WorkspaceAgentMark({ id, name }: { id: string; name: string }) {
  return <Mark of={marks[id] ?? "engine:" + id} label={name} aria-hidden />;
}
