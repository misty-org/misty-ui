import React from "react";
import {
  Activity,
  Folder,
  Library,
  MessageCircle,
  PanelsTopLeft,
  Settings,
} from "lucide-react";
import { AppRail, IconButton, Surface, Text } from "../../../src";

export const meta = {
  name: "AppRail",
  file: "navigation/AppRail.tsx",
  about: "Use More to open a destination or customize the pins.",
  wide: false,
  order: 16,
};

const destinations = [
  { id: "chats", label: "Chats", icon: <MessageCircle />, count: 2 },
  { id: "projects", label: "Projects", icon: <Folder /> },
  { id: "library", label: "Library", icon: <Library /> },
  { id: "activity", label: "Activity", icon: <Activity /> },
];

export default function AppRailDemo() {
  const [pinned, setPinned] = React.useState(["chats", "projects", "library"]);
  const [hidden, setHidden] = React.useState(false);
  const [page, setPage] = React.useState("Projects");
  return (
    <Surface tone="chrome" radius="lg" className="flex h-80 w-64">
      <AppRail
        side="left"
        autoHide={hidden}
        onAutoHideChange={setHidden}
        start={
          <IconButton
            label="Home"
            tooltipSide="right"
            onClick={() => setPage("Home")}
          >
            <PanelsTopLeft aria-hidden="true" />
          </IconButton>
        }
        end={
          <IconButton
            label="Settings"
            tooltipSide="right"
            onClick={() => setPage("Settings")}
          >
            <Settings aria-hidden="true" />
          </IconButton>
        }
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
