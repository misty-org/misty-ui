import { useState } from "react";
import {
  AgentFace,
  NavRow,
  NavRowLabel,
  Surface,
  WorkbenchBotGroup,
  WorkbenchBotRow,
} from "../../../src";
export const meta = {
  name: "WorkbenchBotGroup",
  file: "navigation/bots/WorkbenchBotRow.tsx",
  about: "Keep the fold control separate from the button that opens a bot.",
  wide: false,
  order: 22,
};
export default function Example() {
  const [expanded, setExpanded] = useState(true);
  return (
    <Surface className="w-72" tone="sidebar">
      <WorkbenchBotGroup name="Atlas" expanded={expanded} onToggle={() => setExpanded(!expanded)}>
        <NavRow face onClick={() => setExpanded(true)}>
          <WorkbenchBotRow
            avatar={<AgentFace size="sm" mark="engine:codex" />}
            name="Atlas"
            line="Release checks"
            unread
          />
        </NavRow>
      </WorkbenchBotGroup>
      {expanded && (
        <NavRow nested="face" onClick={() => setExpanded(false)}>
          <NavRowLabel>Release checks</NavRowLabel>
        </NavRow>
      )}
    </Surface>
  );
}
