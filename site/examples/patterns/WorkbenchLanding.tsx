import { useState } from "react";
import { FolderPlus, GitBranchPlus } from "lucide-react";
import { Button, Text, WorkbenchLanding } from "../../../src";

export const meta = {
  name: "WorkbenchLanding",
  file: "patterns/WorkbenchLanding.tsx",
  about: "Add a sample project to see the actions and shortcuts for an existing project.",
  wide: true,
  order: 13,
};

export default function WorkbenchLandingDemo() {
  const [projects, setProjects] = useState(0);
  const [opened, setOpened] = useState(false);
  const addProject = {
    label: "Add project",
    icon: FolderPlus,
    onClick: () => setProjects((count) => count + 1),
  };
  const createWorkspace = {
    label: "New workspace",
    icon: GitBranchPlus,
    onClick: () => setOpened(true),
  };

  if (opened) {
    return (
      <div className="flex h-96 flex-col items-center justify-center gap-3">
        <Text size="title">Project {projects} workspace</Text>
        <Button onClick={() => setOpened(false)}>Close workspace</Button>
      </div>
    );
  }

  return (
    <div className="h-96 w-full">
      <WorkbenchLanding
        description={projects ? `Choose a workspace for Project ${projects}.` : "Add a project to get started."}
        actions={projects ? [createWorkspace, addProject] : [addProject]}
        shortcuts={projects ? [
          { label: "New workspace", keys: "⇧⌘N" },
          { label: "Previous workspace", keys: "⌥↑" },
          { label: "Next workspace", keys: "⌥↓" },
        ] : []}
      />
    </div>
  );
}
