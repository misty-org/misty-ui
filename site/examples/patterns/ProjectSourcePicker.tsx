import { useState } from "react";
import { ProjectSourcePicker, Text } from "../../../desktop/src";
export const meta = {
  name: "ProjectSourcePicker",
  file: "navigation/workspaces/ProjectSourcePicker.tsx",
  about:
    "Offer project and repository sources with live filtering and arrow navigation.",
  wide: true,
  order: 26,
};
export default function ProjectSourcePickerDemo() {
  const [selection, choose] = useState("");
  return (
    <div className="grid max-w-lg gap-3">
      <ProjectSourcePicker allowLocal onSelect={choose} />
      {selection && <Text tone="muted">Selected {selection}</Text>}
    </div>
  );
}
