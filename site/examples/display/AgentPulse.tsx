import { AgentPulse } from "../../../desktop/src";

export const meta = {
  name: "AgentPulse",
  file: "display/AgentPulse.tsx",
  about: "An agent working, as a pulse in its own color: a tab's faint wash, or the strong glow around the page it works in.",
  wide: true,
  order: 12,
};

export default function Example() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="relative h-40 rounded-xl hairline-outline">
        <AgentPulse kind="glow" tones={["teal"]} />
      </div>
      <div className="relative h-40 rounded-xl hairline-outline">
        <AgentPulse kind="glow" tones={["teal", "pink"]} />
      </div>
      <div className="relative h-9 w-48 rounded-md">
        <AgentPulse kind="wash" tones={["teal"]} />
      </div>
    </div>
  );
}
