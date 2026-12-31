import { useState } from "react";
import { WorkingTreeFiles } from "../../../desktop/src";
export const meta = {
  name: "WorkingTreeFiles",
  file: "patterns/review/WorkingTreeFiles.tsx",
  about: "Browse changed files by folder and select a patch.",
  order: 30,
};
export default function Example() {
  const [path, select] = useState<string | null>(null);
  return (
    <WorkingTreeFiles
      tree
      area="unstaged"
      selected={path}
      onSelect={select}
      entries={[
        { path: "src/main.ts", status: "M", added: 8, removed: 3 },
        { path: "src/menu.ts", status: "A", added: 12 },
      ]}
    />
  );
}
