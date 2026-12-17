import { useState } from "react";
import { TerminalStart, Text } from "../../../src";

export const meta = {
  name: "TerminalStart",
  file: "patterns/TerminalWorkspaceBar.tsx",
  about:
    "Start a private terminal session or choose a project folder explicitly.",
  wide: true,
  order: 20,
};

export default function TerminalStartDemo() {
  const [action, setAction] = useState("");
  return (
    <div className="flex flex-col items-center gap-2">
      <TerminalStart
        busy={false}
        onStart={() => setAction("Start a private session")}
        onOpenFolder={() => setAction("Choose a folder")}
      />
      {action && <Text tone="muted">{action}</Text>}
    </div>
  );
}
