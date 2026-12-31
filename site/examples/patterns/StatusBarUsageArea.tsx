import { useState } from "react";
import {
  AgentLogo,
  StatusBarSurface,
  StatusBarUsageArea,
  type UsageDisplay,
} from "../../../desktop/src";

export const meta = {
  name: "StatusBarUsageArea",
  file: "patterns/usage/StatusBarUsageArea.tsx",
  about:
    "Separated per-agent quota pills (up to four in the bar, with extras behind the more icon) opening a visual gauge panel with an agent rail.",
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
              id: "claude",
              label: "Claude Code",
              icon: <AgentLogo agent="claude" size="1em" />,
              fetchedAt: reported,
              plan: "Max",
              windows: [
                {
                  id: "session",
                  label: "5-hour",
                  usedPercent: 64,
                  resetsAt: reported + 7_800_000,
                },
                {
                  id: "weekly",
                  label: "Weekly",
                  usedPercent: 32,
                  resetsAt: reported + 240_000_000,
                },
              ],
            },
            {
              id: "codex",
              label: "Codex",
              icon: <AgentLogo agent="codex" size="1em" />,
              fetchedAt: reported,
              plan: "Pro",
              creditsLabel: "240 credits",
              windows: [
                {
                  id: "session",
                  label: "5-hour",
                  usedPercent: 88,
                  resetsAt: reported + 3_600_000,
                },
                {
                  id: "weekly",
                  label: "Weekly",
                  usedPercent: 41,
                  resetsAt: reported + 200_000_000,
                },
              ],
            },
            {
              id: "agy",
              label: "Antigravity",
              icon: <AgentLogo agent="agy" size="1em" />,
              fetchedAt: reported,
              windows: [
                {
                  id: "weekly",
                  label: "Claude and GPT models Weekly Limit",
                  usedPercent: 18,
                  resetsAt: reported + 320_000_000,
                },
                {
                  id: "session",
                  label: "Claude and GPT models Five Hour Limit",
                  usedPercent: 0,
                  resetsAt: reported + 14_400_000,
                },
              ],
            },
            {
              id: "grok",
              label: "Grok",
              icon: <AgentLogo agent="grok" size="1em" />,
              windows: [],
              note: "Select this provider to check usage with your local CLI.",
            },
            {
              id: "gemini",
              label: "Gemini CLI",
              icon: <AgentLogo agent="gemini" size="1em" />,
              fetchedAt: reported,
              windows: [
                {
                  id: "daily",
                  label: "Daily",
                  usedPercent: 12,
                  resetsAt: reported + 43_200_000,
                },
              ],
            },
          ]}
        />
      }
    />
  );
}
