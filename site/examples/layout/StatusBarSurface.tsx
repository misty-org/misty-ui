import { useState } from "react";
import { GitBranch, Laptop, Terminal, Users } from "lucide-react";
import { Button, CustomizableBar, StatusBarSurface, Text, type BarLayout } from "../../../desktop/src";

export const meta = {
  name: "StatusBarSurface",
  file: "layout/StatusBarSurface.tsx",
  about: "Drag controls within either group. Right-click a group to choose which controls appear.",
  wide: true,
  order: 16,
};

const workspace = { order: ["branch", "team"], hidden: [] };
const machine = { order: ["host", "terminal"], hidden: [] };

export default function StatusBarDemo() {
  const [left, setLeft] = useState<BarLayout>(workspace);
  const [right, setRight] = useState<BarLayout>(machine);
  const [selection, setSelection] = useState("Workspace");
  const items = {
    branch: { label: "Branch", icon: GitBranch, value: "main" },
    team: { label: "Team", icon: Users, value: "Team" },
    host: { label: "Host", icon: Laptop, value: "This machine" },
    terminal: { label: "Terminal", icon: Terminal, value: "Terminal" },
  };
  const controls = Object.fromEntries(
    Object.entries(items).map(([id, { label, icon, value }]) => [
      id,
      {
        label,
        node: (
          <Button
            variant="quiet"
            icon={icon}
            aria-pressed={selection === label}
            onClick={() => setSelection(label)}
          >
            {value}
          </Button>
        ),
      },
    ]),
  );

  return (
    <div className="flex w-full min-w-0 flex-col">
      <div className="grid h-24 place-items-center">
        <Text>{selection}</Text>
      </div>
      <StatusBarSurface
        start={
          <CustomizableBar
            label="Workspace"
            axis="x"
            items={controls}
            layout={left}
            onChange={setLeft}
            onReset={() => setLeft(workspace)}
            className="flex-1 gap-1 self-stretch"
          />
        }
        end={
          <CustomizableBar
            label="Machine"
            axis="x"
            items={controls}
            layout={right}
            onChange={setRight}
            onReset={() => setRight(machine)}
            className="gap-1 self-stretch"
          />
        }
      />
    </div>
  );
}
