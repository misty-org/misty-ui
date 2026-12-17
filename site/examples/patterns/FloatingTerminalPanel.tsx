import { useState } from "react";
import {
  Button,
  FloatingTerminalPanel,
  Text,
  type FloatingTerminalLayout,
} from "../../../src";
export const meta = {
  name: "FloatingTerminalPanel",
  file: "patterns/floating_terminal/FloatingTerminalPanel.tsx",
  about:
    "Move and resize the terminal or double-click its title to maximize it.",
  wide: true,
  order: 20,
};
export default function FloatingTerminalDemo() {
  const [open, setOpen] = useState(false);
  const [layout, setLayout] = useState<FloatingTerminalLayout>();
  const [expanded, setExpanded] = useState(false);
  return (
    <>
      <FloatingTerminalPanel
        open={open}
        onOpenChange={setOpen}
        layout={layout}
        onLayoutChange={setLayout}
        trigger={<Button>Show floating terminal</Button>}
        onExpand={() => setExpanded(true)}
      >
        <Text size="control">Local terminal preview</Text>
      </FloatingTerminalPanel>
      {expanded && <Text size="meta">Terminal mode selected</Text>}
    </>
  );
}
