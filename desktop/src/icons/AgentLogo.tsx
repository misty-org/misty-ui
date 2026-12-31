import type { CSSProperties } from "react";
import { Text } from "../display/Text";
import { Mark } from "./Mark";

export interface AgentLogoProps {
  /** The agent's id, such as `claude`, `qwen-code` or `opencode`. */
  agent: string;
  /** The agent's name, for one Misty has no artwork for yet: its initial shows. Its id by default. */
  name?: string;
  size?: number | string;
  className?: string;
  style?: CSSProperties;
}

/**
 * The one way to show which agent something is: its own logo, and never a robot, a chip or an empty
 * space. Put it in the `icon` or `leading` of whatever names the agent. It is silent for a screen
 * reader, which reads the name beside it.
 *
 * `scripts/agentLogos.ts` reads the code for an agent's name shown without one, and the tests fail
 * on it, here and in the apps.
 *
 * ```tsx
 * <MenuRadioItem value={agent.id} icon={<AgentLogo agent={agent.id} />} label={agent.name} />
 * ```
 */
export function AgentLogo({ agent, name, ...props }: AgentLogoProps) {
  return <Mark of={`engine:${agent}`} label={name} aria-hidden {...props} />;
}

/**
 * Every agent that worked on one thing, in its icon slot: up to three logos side by side, the one in use first,
 * then how many more ("+2"). Logos never overlap, which would cut them up; people's faces do, in `FaceStack`.
 * One agent looks the same as an `AgentLogo`. It is silent for a screen reader, so say the names beside it.
 *
 * ```tsx
 * <AgentLogos agents={["claude", "codex"]} />
 * ```
 */
export function AgentLogos({ agents, most = 3 }: { agents: readonly string[]; most?: number }) {
  const more = agents.length - most;
  return (
    <span data-slot="agent-logos" aria-hidden="true" className="flex shrink-0 items-center gap-0.75">
      {agents.slice(0, most).map((agent) => (
        <AgentLogo key={agent} agent={agent} />
      ))}
      {more > 0 ? (
        <Text as="span" bare size="micro" tone="muted">
          +{more}
        </Text>
      ) : null}
    </span>
  );
}
