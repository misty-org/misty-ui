import React from "react";
import { Plus } from "lucide-react";
import { Avatar, AvatarFallback, SpaceRail, SpaceRailItem, Surface } from "../../../src";

export const meta = {
  name: "SpaceRail · SpaceRailItem · SpaceRailDivider",
  file: "navigation/SpaceRail.tsx",
  about: "",
  wide: false,
  order: 15,
};

function SpaceRailDemo() {
  const [selected, setSelected] = React.useState("core");
  return (
    <Surface tone="chrome" radius="lg" className="h-80 w-fit p-1">
      <SpaceRail label="Spaces">
        <SpaceRailItem
          label="Misty Core"
          selected={selected === "core"}
          onSelect={() => setSelected("core")}
        >
          <Avatar shape="tile" tone="blue">
            <AvatarFallback>MC</AvatarFallback>
          </Avatar>
        </SpaceRailItem>
        <SpaceRailItem
          label="Design Lab"
          selected={selected === "design"}
          count={2}
          onSelect={() => setSelected("design")}
        >
          <Avatar shape="tile" tone="violet">
            <AvatarFallback>DL</AvatarFallback>
          </Avatar>
        </SpaceRailItem>
        <SpaceRailItem
          label="Weekend Build"
          selected={selected === "weekend"}
          state="working"
          onSelect={() => setSelected("weekend")}
        >
          <Avatar shape="tile" tone="green">
            <AvatarFallback>WB</AvatarFallback>
          </Avatar>
        </SpaceRailItem>
        <SpaceRailItem label="New Space" onSelect={() => setSelected("core")}>
          <Plus aria-hidden="true" />
        </SpaceRailItem>
      </SpaceRail>
    </Surface>
  );
}

export default SpaceRailDemo;
