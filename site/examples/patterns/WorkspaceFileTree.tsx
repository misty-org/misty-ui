import { useState } from "react";
import { WorkspaceFileTree } from "../../../desktop/src";
export const meta = {
  name: "WorkspaceFileTree",
  file: "navigation/workspaces/WorkspaceFileTree.tsx",
  about: "Lazily browse the current workspace and jump to files by path.",
  wide: true,
  order: 27,
};
const list = async (path: string) =>
  path
    ? [{ name: "index.ts", isDir: false }]
    : [
        { name: "src", isDir: true },
        { name: "README.md", isDir: false },
      ];
export default function WorkspaceFileTreeDemo() {
  const [path, choose] = useState("src/index.ts");
  return (
    <div className="h-64 max-w-md">
      <WorkspaceFileTree
        title="Website"
        selected={path}
        list={list}
        onOpen={choose}
        onQuickOpen={() => choose("src/index.ts")}
      />
    </div>
  );
}
