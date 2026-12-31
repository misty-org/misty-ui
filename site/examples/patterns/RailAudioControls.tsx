import { Headphones, Mic } from "lucide-react";
import { useState } from "react";
import { CallControl, RailAudioControls } from "../../../desktop/src";

export const meta = {
  name: "RailAudioControls",
  file: "patterns/call/RailAudioControls.tsx",
  about: "Mute and deafen directly from a narrow rail.",
  wide: false,
  order: 48,
};

export default function Example() {
  const [mute, setMute] = useState(false);
  const [deaf, setDeaf] = useState(false);
  return (
    <RailAudioControls>
      <CallControl
        quiet
        off={mute}
        label={mute ? "Unmute" : "Mute"}
        onClick={() => setMute(!mute)}
      >
        <Mic />
      </CallControl>
      <CallControl
        quiet
        off={deaf}
        label={deaf ? "Undeafen" : "Deafen"}
        onClick={() => setDeaf(!deaf)}
      >
        <Headphones />
      </CallControl>
    </RailAudioControls>
  );
}
