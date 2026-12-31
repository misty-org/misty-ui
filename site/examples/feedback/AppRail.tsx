import React from "react";
import { Bot, Brain, Library, List, MessagesSquare } from "lucide-react";
import {
  AppRail,
  Avatar,
  AvatarFallback,
  IconButton,
  Surface,
  Text,
} from "../../../desktop/src";

export const meta = {
  name: "AppRail",
  file: "navigation/AppRail.tsx",
  about:
    "The Space's picture opens and folds a tray with the Space's own places. The places that follow the person everywhere stand right under it.",
  wide: false,
  order: 16,
};

const gradient =
  "linear-gradient(140deg, var(--color-tone-green), color-mix(in srgb, var(--color-tone-blue) 70%, black))";

const destinations = [
  { id: "tasks", label: "Tasks", icon: <List />, group: "space" },
  {
    id: "social",
    label: "Social",
    icon: <MessagesSquare />,
    group: "space",
    count: 2,
  },
  { id: "library", label: "Library", icon: <Library />, group: "space" },
  { id: "bots", label: "Bots", icon: <Bot />, group: "yours", count: 1 },
  { id: "memory", label: "Memory", icon: <Brain />, group: "yours" },
];

export default function AppRailDemo() {
  const [pinned, setPinned] = React.useState(destinations.map(({ id }) => id));
  const [hidden, setHidden] = React.useState(false);
  const [page, setPage] = React.useState("Tasks");
  const [open, setOpen] = React.useState(true);
  const inSpace = destinations.some(({ label, group }) => label === page && group === "space");
  return (
    <Surface tone="chrome" radius="lg" className="flex h-[28rem] w-64">
      <AppRail
        side="left"
        autoHide={hidden}
        onAutoHideChange={setHidden}
        space={
          <IconButton
            label="Acme"
            tooltipSide="right"
            aria-current={!open && inSpace ? "page" : undefined}
            onClick={() => setOpen(!open)}
          >
            <Avatar shape="tile" className="size-full rounded-[inherit]">
              <AvatarFallback className="text-white" style={{ background: gradient }}>A</AvatarFallback>
            </Avatar>
          </IconButton>
        }
        spaceOpen={open}
        spaceTint={gradient}
        items={destinations.map((item) => ({
          ...item,
          active: page === item.label,
          onSelect: () => setPage(item.label),
        }))}
        pinned={pinned}
        onPinnedChange={setPinned}
      />
      <div className="grid flex-1 place-items-center">
        <Text>{page}</Text>
      </div>
    </Surface>
  );
}
