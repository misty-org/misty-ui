import { useState } from "react";
import { chatToolIcons, Surface, Text, Toolkit } from "../../../src";

export const meta = {
  name: "Toolkit",
  file: "layout/Toolkit.tsx",
  about: "An agent chat's toolkit: the tools that open panes in the side panel.",
  wide: true,
  order: 16,
};

const tools = [
  ["changes", "Changes", chatToolIcons.changes, "⇧⌘D"],
  ["browser", "Browser", chatToolIcons.browser, "⇧⌘B"],
  ["files", "Files", chatToolIcons.files, "⇧⌘F"],
  ["terminal", "Terminal", chatToolIcons.terminal, "⌘J"],
  ["sideChat", "Side chat", chatToolIcons.sideChat, "⌘;"],
  ["tasks", "Background tasks", chatToolIcons.tasks, undefined],
] as const;

export default function Example() {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <Surface tone="page" className="flex h-80 rounded-lg">
      <div className="min-w-0 flex-1 p-4">
        <Text size="body" tone="muted">
          {open ? `Opened ${open}` : "The chat"}
        </Text>
      </div>
      <Toolkit
        label="Tools"
        tools={tools.map(([id, label, icon, shortcut]) => ({
          id,
          label,
          icon,
          shortcut,
          onSelect: () => setOpen(label),
        }))}
      />
    </Surface>
  );
}
