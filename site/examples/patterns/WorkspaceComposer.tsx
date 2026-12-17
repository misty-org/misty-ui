import { useState } from "react";
import {
  Button,
  WorkspaceComposer,
  Text,
  type WorkspaceEntry,
} from "../../../src";

export const meta = {
  name: "WorkspaceComposer",
  file: "navigation/workspaces/WorkspaceComposer.tsx",
  about:
    "Give a workspace a suggested or custom name, set its status and optionally link a project.",
  wide: true,
  order: 21,
};

export default function WorkspaceComposerDemo() {
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<WorkspaceEntry[]>([]);
  return (
    <div className="flex flex-col items-center gap-2">
      <Button onClick={() => setOpen(true)}>New workspace</Button>
      {entries.length > 0 && (
        <Text tone="muted">{entries.map((item) => item.name).join(", ")}</Text>
      )}
      {open && (
        <WorkspaceComposer
          entries={entries}
          projects={[{ id: "web", name: "Website" }]}
          onClose={() => setOpen(false)}
          onSave={(draft) => {
            setEntries([
              ...entries,
              {
                ...draft,
                id: String(entries.length),
                lastActivityAt: Date.now(),
              },
            ]);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}
