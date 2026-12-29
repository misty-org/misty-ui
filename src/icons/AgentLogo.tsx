import type { CSSProperties } from "react";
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
 * `scripts/agent_logos.ts` reads the code for an agent's name shown without one, and the tests fail
 * on it, here and in the apps.
 *
 * ```tsx
 * <MenuRadioItem value={agent.id} icon={<AgentLogo agent={agent.id} />} label={agent.name} />
 * ```
 */
export function AgentLogo({ agent, name, ...props }: AgentLogoProps) {
  return <Mark of={`engine:${agent}`} label={name} aria-hidden {...props} />;
}
