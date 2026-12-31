import { useState } from "react";
import { Folder, MessageCircle, Users } from "lucide-react";
import { AppRail, AppWorkspaceShell, Button, PaneFrame, StatusBarSurface, Surface, Text } from "../../../desktop/src";

export const meta = {
  name: "AppWorkspaceShell",
  file: "layout/AppWorkspaceShell.tsx",
  about: "Move the rail or hide the status bar while keeping the selected pane open.",
  wide: true,
  order: 17,
};

const destinations = [
  { label: "Chats", icon: <MessageCircle /> },
  { label: "Projects", icon: <Folder /> },
  { label: "Team", icon: <Users /> },
];

export default function AppWorkspaceShellDemo() {
  const [side, setSide] = useState<"left" | "right">("left");
  const [showStatus, setShowStatus] = useState(true);
  const [page, setPage] = useState("Projects");
  const [pins, setPins] = useState(["Chats", "Projects", "Team"]);
  const contentColumn = side === "left" ? 2 : 1;

  return (
    <div className="h-80 w-full">
      <AppWorkspaceShell
        side={side}
        radius="lg"
        header={
          <>
            <div aria-hidden className="h-1" style={{ gridRow: 1, gridColumn: contentColumn }} />
            <div className="flex flex-wrap items-center gap-2 p-1" style={{ gridRow: 2, gridColumn: "1 / -1" }}>
              <Button variant="quiet" onClick={() => setSide(side === "left" ? "right" : "left")}>
                Move rail {side === "left" ? "right" : "left"}
              </Button>
              <Button variant="quiet" onClick={() => setShowStatus(!showStatus)}>
                {showStatus ? "Hide status bar" : "Show status bar"}
              </Button>
            </div>
          </>
        }
        navigation={
          <div className="min-h-0" style={{ gridRow: 3, gridColumn: side === "left" ? 1 : 2 }}>
            <AppRail
              side={side}
              items={destinations.map((item) => ({
                ...item,
                id: item.label,
                active: page === item.label,
                onSelect: () => setPage(item.label),
              }))}
              pinned={pins}
              onPinnedChange={setPins}
            />
          </div>
        }
        statusBar={showStatus && (
          <StatusBarSurface
            style={{ gridColumn: "1 / -1", gridRow: 4 }}
            start={<Text>Misty</Text>}
            end={<Text>This machine</Text>}
          />
        )}
      >
        <PaneFrame className="min-h-0 min-w-0" style={{ gridRow: 3, gridColumn: contentColumn }}>
          <Surface tone="page" edge="hairline" radius="lg" className="grid h-full place-items-center">
            <Text size="title">{page}</Text>
          </Surface>
        </PaneFrame>
      </AppWorkspaceShell>
    </div>
  );
}
