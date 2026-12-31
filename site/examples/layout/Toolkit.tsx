import { useState } from "react";
import { chatToolIcons, Surface, Toolkit, Text } from "../../../desktop/src";

export const meta = {
  name: "Toolkit",
  file: "layout/Toolkit.tsx",
  about: "The tools an agent chat's empty side panel lists.",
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
    <Surface tone="page" className="flex h-96 flex-col rounded-lg">
      {open ? (
        <Text size="body" tone="muted">
          Opened {open}
        </Text>
      ) : null}
      <Toolkit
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
