import {
  AddAppTile,
  AgentTile,
  AppLogoImage,
  AppTile,
  Avatar,
  AvatarFallback,
  MistyAppLogo,
  SpaceTile,
  spaceIcons,
} from "../../../src";

export const meta = {
  name: "AppTile · AddAppTile · AgentTile · SpaceTile",
  file: "patterns/home/AppTile.tsx",
  about: "",
  wide: false,
  order: 7,
};

const picture = (initials: string, tone: "pink" | "blue" | "green") => (
  <Avatar shape="tile" tone={tone} className="size-14">
    <AvatarFallback>{initials}</AvatarFallback>
  </Avatar>
);

const face = (initials: string, tone: "violet" | "teal") => (
  <Avatar size="xl" tone={tone} className="size-14">
    <AvatarFallback>{initials}</AvatarFallback>
  </Avatar>
);

export default function Example() {
  return (
    <div className="grid gap-3">
      <div className="flex gap-3">
        <AppTile mark={<MistyAppLogo icon={spaceIcons.files} />} label="Files" />
        <AppTile mark={<MistyAppLogo icon={spaceIcons.projects} />} label="Projects" />
        <AppTile mark={<AppLogoImage name="Excalidraw" size="launcher" />} label="Excalidraw" />
        <AppTile mark={<AppLogoImage name="Penpot" size="launcher" />} label="Penpot" badge={2} />
        <AppTile mark={<AppLogoImage name="Kdenlive" size="launcher" />} label="Kdenlive" />
        <AddAppTile />
      </div>
      <div className="flex gap-3">
        <AgentTile
          face={face("J", "violet")}
          label="Juno"
          line="Writing the launch plan"
          state="working"
        />
        <AgentTile
          face={face("P", "teal")}
          label="Pixel"
          line="Needs you"
          state="waiting"
        />
        <AgentTile face={face("S", "violet")} label="Scout" line="Ready" />
        <AddAppTile label="New agent" />
      </div>
      <div className="flex gap-3">
        <SpaceTile mark={picture("CP", "pink")} label="cotton pickers" selected />
        <SpaceTile mark={picture("DS", "blue")} label="design squad" count={3} />
        <SpaceTile mark={picture("HQ", "green")} label="studio hq" state="waiting" />
        <AddAppTile label="New Space" />
      </div>
    </div>
  );
}
