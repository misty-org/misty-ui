import { useState } from "react";
import {
  Button,
  WorkspaceJumpPalette,
  Text,
  type WorkspaceEntry,
} from "../../../src";

export const meta = {
  name: "WorkspaceJumpPalette",
  file: "navigation/workspaces/WorkspaceJumpPalette.tsx",
  about:
    "Jump to a recent workspace, find one by project or status, or restore an archived workspace.",
  wide: true,
  order: 22,
};

const entries: WorkspaceEntry[] = [
  {
    id: "one",
    name: "Launch",
    status: "in-progress",
    projectId: "web",
    lastActivityAt: 300,
  },
  { id: "two", name: "Docs", status: "in-review", lastActivityAt: 200 },
  {
    id: "archive",
    name: "Prototype",
    status: "completed",
    archived: true,
    lastActivityAt: 100,
  },
];
export default function WorkspaceJumpPaletteDemo() {
  const [open, setOpen] = useState(false);
  const [action, setAction] = useState("");
  const finish = (message: string) => {
    setAction(message);
    setOpen(false);
  };
  const name = (id: string) => entries.find((entry) => entry.id === id)?.name;
  return (
    <div className="flex flex-col items-center gap-2">
      <Button onClick={() => setOpen(true)}>Switch workspace</Button>
      {action && <Text tone="muted">{action}</Text>}
      {open && (
        <WorkspaceJumpPalette
          entries={entries}
          projects={[{ id: "web", name: "Website" }]}
          onClose={() => setOpen(false)}
          onOpen={(id) => finish("Open " + name(id))}
          onRestore={(id) => finish("Restore " + name(id))}
          onCreate={(label) => finish("Create " + (label || "new workspace"))}
        />
      )}
    </div>
  );
}
