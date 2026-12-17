import { useState } from "react";
import { Mark, StatusBarSurface, StatusBarUsageArea, type UsageDisplay } from "../../../src";

export const meta = {
  name: "StatusBarUsageArea",
  file: "patterns/usage/StatusBarUsageArea.tsx",
  about:
    "Sample CLI reports. Open Usage to change the units or select a provider for its reset times.",
  wide: true,
  order: 18,
};

export default function StatusBarUsageDemo() {
  const [display, setDisplay] = useState<UsageDisplay>("used");
  const [hidden, setHidden] = useState<string[]>([]);
  const [reported, setReported] = useState(Date.now);
  return (
    <StatusBarSurface
      usage={
        <StatusBarUsageArea
          display={display}
          onDisplayChange={setDisplay}
          hidden={hidden}
          onHiddenChange={setHidden}
          onRefresh={() => setReported(Date.now())}
          providers={[
            {
              id: "codex",
              label: "Codex",
              icon: <Mark of="engine:codex" size="1em" />,
              fetchedAt: reported,
              plan: "Pro",
              windows: [
                { id: "session", label: "5-hour", usedPercent: 42, resetsAt: reported + 3_600_000 },
                {
                  id: "weekly",
                  label: "Weekly",
                  usedPercent: 21,
                  resetsAt: reported + 200_000_000,
                },
              ],
            },
            {
              id: "claude",
              label: "Claude Code",
              icon: <Mark of="engine:claude" size="1em" />,
              fetchedAt: reported,
              windows: [
                {
                  id: "weekly",
                  label: "Weekly",
                  usedPercent: 86,
                  resetsAt: reported + 240_000_000,
                },
              ],
            },
          ]}
        />
      }
    />
  );
}
