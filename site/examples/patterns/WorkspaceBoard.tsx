import { useState } from "react";
import {
  Button,
  Text,
  WorkspaceBoard,
  moveWorkspaceCards,
  type WorkspaceEntry,
} from "../../../src";
export const meta = {
  name: "WorkspaceBoard",
  file: "navigation/workspaces/WorkspaceBoard.tsx",
  about:
    "Search and organize local workspaces by status. Drag a workspace or move a focused card with Alt, Shift and the arrow keys.",
  wide: true,
  order: 23,
};
const sample: WorkspaceEntry[] = [
  { id: "docs", name: "Guides", status: "todo", lastActivityAt: 100 },
  {
    id: "web",
    name: "Navigation",
    projectId: "web",
    status: "in-progress",
    lastActivityAt: 200,
  },
  {
    id: "review",
    name: "Search changes",
    status: "in-review",
    lastActivityAt: 300,
  },
];
export default function WorkspaceBoardDemo() {
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState(sample);
  const [pinned, setPinned] = useState(["web"]);
  const [action, setAction] = useState("");
  const [width, setWidth] = useState(308);
  const name = (id: string) => entries.find((entry) => entry.id === id)?.name;
  return (
    <div className="flex flex-col items-center gap-1">
      <Button onClick={() => setOpen(true)}>Workspace board</Button>
      {action && <Text tone="muted">{action}</Text>}
      {open && (
        <WorkspaceBoard
          entries={entries}
          projects={[{ id: "web", name: "Website" }]}
          pinned={pinned}
          width={width}
          onResize={setWidth}
          onClose={() => setOpen(false)}
          onOpen={(id) => {
            setAction("Open " + name(id));
            setOpen(false);
          }}
          onEdit={(id) => {
            setAction("Edit " + name(id));
            setOpen(false);
          }}
          onCreate={(status) =>
            setEntries([
              ...entries,
              {
                id: String(entries.length),
                name: "Workspace " + (entries.length + 1),
                status,
                lastActivityAt: Date.now(),
              },
            ])
          }
          onPin={(id) =>
            setPinned(
              pinned.includes(id)
                ? pinned.filter((item) => item !== id)
                : [...pinned, id],
            )
          }
          onArchive={(id) =>
            setEntries(
              entries.map((item) =>
                item.id === id ? { ...item, archived: true } : item,
              ),
            )
          }
          onMove={(ids, to, before) =>
            setEntries(moveWorkspaceCards(entries, ids, to, before, Date.now()))
          }
        />
      )}
    </div>
  );
}
