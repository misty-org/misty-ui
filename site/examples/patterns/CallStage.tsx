import { MicOff, MonitorUp, Video } from "lucide-react";
import {
  CallLeave,
  Avatar,
  AvatarFallback,
  CallBar,
  Button,
  CallControl,
  CallLobby,
  LobbyFaces,
  CallReactions,
  CallStage,
  CallTile,
  IconButton,
  MenuRadioGroup,
  MenuRadioItem,
  ToolbarDivider,
} from "../../../desktop/src";

export const meta = {
  name: "CallStage",
  file: "patterns/call/CallStage.tsx",
  about: "",
  wide: true,
  order: 40,
};

const face = (initial: string) => (
  <Avatar size="lg">
    <AvatarFallback>{initial}</AvatarFallback>
  </Avatar>
);

export default function Example() {
  return (
    <div className="flex h-96 flex-col">
      <CallStage>
        <CallTile name="Ana" speaking face={face("A")} />
        <CallTile
          name="Sam"
          muted
          hand
          handPlace={1}
          reaction={{ key: 1, emoji: "🎉" }}
          face={face("S")}
        />
        <CallTile name="Ada" muted deafened face={face("A")} />
        <CallTile name="Lee" weak hand handPlace={2} face={face("L")} />
      </CallStage>
      <CallBar>
        <CallControl
          label="Unmute"
          off
          menuLabel="Audio devices"
          menu={
            <>
              <MenuRadioGroup value="built-in" onValueChange={() => {}}>
                <MenuRadioItem
                  value="built-in"
                  label="MacBook Pro Microphone"
                />
                <MenuRadioItem value="usb" label="Shure MV7" />
              </MenuRadioGroup>
            </>
          }
        >
          <MicOff />
        </CallControl>
        <CallControl label="Turn camera off">
          <Video />
        </CallControl>
        <CallReactions
          reactions={[
            { emoji: "👍", label: "Thumbs up" },
            { emoji: "🎉", label: "Party" },
          ]}
          onPick={() => {}}
        />
        <IconButton label="Share screen">
          <MonitorUp />
        </IconButton>
        <ToolbarDivider />
        <CallLeave onClick={() => {}} />
      </CallBar>
    </div>
  );
}

export function Lobby() {
  return (
    <div className="flex h-96 flex-col">
      <CallLobby
        controls={
          <>
            <CallControl label="Mute">
              <MicOff />
            </CallControl>
            <CallControl label="Turn camera on" off>
              <Video />
            </CallControl>
          </>
        }
        title="Lounge"
        line="Ana, Sam and 5 others are here"
        faces={
          <LobbyFaces
            size="xl"
            people={["Ana", "Sam", "Jo", "Rey", "Tia", "Lu", "Kai"].map((name) => ({
              id: name,
              name,
              face: (
                <Avatar size="xl">
                  <AvatarFallback>{name[0]}</AvatarFallback>
                </Avatar>
              ),
            }))}
          />
        }
        action={
          <Button variant="primary">
            Join
          </Button>
        }
      />
    </div>
  );
}
