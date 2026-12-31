import { useState } from "react";
import {
  ResourceManager,
  StatusBarSurface,
  Text,
  type ResourceSession,
} from "../../../desktop/src";

export const meta = {
  name: "ResourceManager",
  file: "patterns/resources/ResourceManager.tsx",
  about:
    "Inspect host usage and open or end sample shell sessions grouped by workspace.",
  wide: true,
  order: 19,
};

const sample: ResourceSession[] = [
  {
    id: "one",
    workspace: "Website",
    folder: "/projects/Website",
    label: "Dev server",
    binding: "bound",
    state: "working",
    agent: null,
  },
  {
    id: "two",
    workspace: "Website",
    folder: "/projects/Website",
    label: "Shell",
    binding: "unbound",
    state: "idle",
    agent: null,
  },
];

export default function ResourceManagerDemo() {
  const [open, setOpen] = useState(false);
  const [sessions, setSessions] = useState(sample);
  const [active, setActive] = useState<string>();
  return (
    <StatusBarSurface
      start={<Text size="meta">{active ?? "This computer"}</Text>}
      end={
        <ResourceManager
          open={open}
          onOpenChange={setOpen}
          host={{
            cpuCount: 8,
            cpuPercent: 12,
            memoryShare: 0.5,
            memoryLabel: "8 GB of 16 GB",
          }}
          sessions={sessions}
          onRefresh={() => setSessions(sample)}
          onReveal={async (session) => setActive(session.label)}
          onEnd={async (session) =>
            setSessions((previous) =>
              previous.filter((s) => s.id !== session.id),
            )
          }
        />
      }
    />
  );
}
