import { Mark } from "./Mark";

/**
 * The one way to show which agent something is: its own logo, and never a robot, a chip or an empty
 * space. Put it in the `face` or `mark` of whatever names the agent. `scripts/agent_logos.ts` reads
 * the code for an agent's name shown without one, and the tests fail on it.
 */
export function AgentLogo({ agent, name, size }: { agent: string; name?: string; size?: number }) {
  return <Mark of={`engine:${agent}`} name={name} size={size} />;
}
