import { MonitorUp, Video } from "lucide-react";
import { useState } from "react";
import { CallDockCard, CallLeave, CallReactions, IconButton } from "../../../desktop/src";

export const meta = { name: "CallDockCard", file: "patterns/call/CallDockCard.tsx", about: "The call you're in, at the sidebar's foot: where it is, then camera, screen share, reactions and a quiet Leave.", wide: false, order: 47 };

export default function Example() {
  const [camera, setCamera] = useState(false);
  const [screen, setScreen] = useState(false);
  return (
    <div className="max-w-72">
      <CallDockCard title="ngerz only" line="Voice connected" state="connected" onOpen={() => {}}>
        <IconButton label={camera ? "Turn camera off" : "Turn camera on"} aria-pressed={camera} onClick={() => setCamera(!camera)}>
          <Video />
        </IconButton>
        <IconButton label={screen ? "Stop sharing" : "Share screen"} aria-pressed={screen} onClick={() => setScreen(!screen)}>
          <MonitorUp />
        </IconButton>
        <CallReactions quiet reactions={[{ emoji: "👍", label: "Thumbs up" }, { emoji: "😂", label: "Laughing" }]} onPick={() => {}} />
        <CallLeave quiet onClick={() => {}} />
      </CallDockCard>
    </div>
  );
}
