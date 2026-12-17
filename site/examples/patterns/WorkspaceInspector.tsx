import { useState } from "react";
import {
  Button,
  WorkspaceInspector,
  Text,
  type InspectorTab,
} from "../../../src";

export const meta = {
  name: "WorkspaceInspector",
  file: "navigation/workspaces/WorkspaceInspector.tsx",
  about:
    "Find a terminal’s local development links and inspect the connections available to you.",
  wide: true,
  order: 24,
};
const terminals = [
  {
    id: "tty",
    label: "Dev server",
    workspace: { id: "demo", name: "Website" },
    origins: ["http://localhost:5173"],
  },
  { id: "build", label: "Bundler", origins: [] },
];
export default function WorkspaceInspectorDemo() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<InspectorTab>("ports");
  const [message, setMessage] = useState("");
  function finish(next: string) {
    setMessage(next);
    setOpen(false);
  }
  return (
    <div className="flex flex-col items-center gap-2">
      <Button onClick={() => setOpen(true)}>Inspect workspace</Button>
      {message && <Text tone="muted">{message}</Text>}
      {open && (
        <WorkspaceInspector
          tab={tab}
          onTabChange={setTab}
          busy={false}
          active="demo"
          terminals={terminals}
          connections={<Text tone="muted">No paired computers</Text>}
          onClose={() => setOpen(false)}
          onRefresh={() => finish("Refresh terminals")}
          onReveal={(id) => finish("Show " + id)}
          onOpen={(_, origin) => finish("Open " + origin)}
          onCopy={(_, origin) => finish("Copy " + origin)}
        />
      )}
    </div>
  );
}
