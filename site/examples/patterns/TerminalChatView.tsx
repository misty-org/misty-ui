import { useState } from "react";
import {
  TerminalChatView,
  TerminalViewSwitch,
  Text,
  type TerminalPresentation,
} from "../../../src";

export const meta = {
  name: "TerminalChatView",
  file: "patterns/TerminalChatView.tsx",
  about:
    "Switch a local agent pane between its terminal and a saved conversation.",
  wide: true,
  order: 14,
};

export default function TerminalChatViewDemo() {
  const [value, setValue] = useState<TerminalPresentation>("auto");
  return (
    <div className="flex h-96 w-full flex-col gap-2">
      <TerminalViewSwitch value={value} onChange={setValue} />
      {value === "terminal" ? (
        <Text>Terminal selected</Text>
      ) : (
        <TerminalChatView
          title="Review the search changes"
          agent="Codex"
          messages={[
            { role: "user", text: "What changed in search?" },
            {
              role: "assistant",
              text: "Search now includes archived notes when the filter is on.",
            },
          ]}
          onTerminal={() => setValue("terminal")}
        />
      )}
    </div>
  );
}
