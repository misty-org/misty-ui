import { useState } from "react";
import { FolderGit2, GitBranch, PanelsTopLeft, Plus } from "lucide-react";
import { IconButton, Surface, WorkbenchSidebar, type WorkbenchListState } from "../../../src";

export const meta = {
  name: "WorkbenchSidebar",
  file: "navigation/workbench/WorkbenchSidebar.tsx",
  about: "Search across sections, pin a branch from its menu, or reveal the active workspace.",
  wide: false,
  order: 17,
};

export default function Example() {
  const [state, setState] = useState<WorkbenchListState>({
    sort: "default",
    collapsed: [],
    pinned: [],
  });
  const [count, setCount] = useState(1);
  const [selected, setSelected] = useState("workspace-1");
  const row = (id: string, title: string, icon: React.ReactNode) => ({
    id,
    title,
    icon,
    current: selected === id,
    onOpen: () => setSelected(id),
  });
  return (
    <Surface tone="sidebar" radius="lg" className="h-96 w-72 overflow-y-auto p-2">
      <WorkbenchSidebar
        state={state}
        onChange={setState}
        sections={[
          {
            id: "workspaces",
            title: "Workspaces",
            tools: (
              <IconButton
                label="New workspace"
                onClick={() => {
                  setCount(count + 1);
                  setSelected("workspace-" + (count + 1));
                }}
              >
                <Plus />
              </IconButton>
            ),
            rows: Array.from({ length: count }, (_, i) =>
              row("workspace-" + (i + 1), "Workspace " + (i + 1), <PanelsTopLeft />),
            ),
          },
          { id: "projects", title: "Projects", rows: [row("project", "Misty", <FolderGit2 />)] },
          {
            id: "worktrees",
            title: "Worktrees",
            rows: ["main", "fix-sidebar", "docs"].map((name) => row(name, name, <GitBranch />)),
          },
        ]}
      />
    </Surface>
  );
}
