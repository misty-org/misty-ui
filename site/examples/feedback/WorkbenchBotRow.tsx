import { AgentFace, NavRow, Surface, WorkbenchBotGroup, WorkbenchBotRow } from "../../../src";
import { useState } from "react";
export const meta = {
  name: "WorkbenchBotRow",
  file: "navigation/bots/WorkbenchBotRow.tsx",
  about: "The name, picture and latest activity inside a bot's navigation row.",
  wide: false,
  order: 21,
};
export default function Example() {
  const [working, setWorking] = useState(false);
  return (
    <Surface className="w-72" tone="sidebar">
      <WorkbenchBotGroup name="Milo">
        <NavRow face onClick={() => setWorking(!working)}>
          <WorkbenchBotRow
            avatar={<AgentFace size="sm" mark="engine:claude" />}
            name="Milo"
            line={working ? "Working" : "Review pull requests"}
            working={working}
          />
        </NavRow>
      </WorkbenchBotGroup>
    </Surface>
  );
}
