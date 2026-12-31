import { createContext, useContext, type ReactNode } from "react";
import { RailContextMenu } from "../../navigation/rail/RailContextMenu";
import { ContextMenuContent } from "../../overlays/ContextMenu";

const AudioRail = createContext(false);
export function useAudioRail() {
  return useContext(AudioRail);
}

export interface RailAudioControlsProps {
  /** The active call, if any. A suspended or idle call takes no room. */
  call?: ReactNode;
  /** Microphone and headphone toggles. Their device choices stay on right-click. */
  children: ReactNode;
}

/** Keep mute and deafen directly available even when the sidebar is collapsed. */
export function RailAudioControls({ call, children }: RailAudioControlsProps) {
  return (
    <AudioRail.Provider value>
      <div
        data-slot="rail-audio-controls"
        role="group"
        aria-label="Audio controls"
        className="flex flex-col items-center gap-1"
      >
        {call}
        {children}
      </div>
    </AudioRail.Provider>
  );
}

/** A device menu leaves the primary click and Space/Enter for the toggle. */
export function RailDeviceMenu({
  label,
  menu,
  children,
}: {
  label: string;
  menu: ReactNode;
  children: ReactNode;
}) {
  return (
    <RailContextMenu trigger={children}>
      <ContextMenuContent aria-label={label} width="lg">
        {menu}
      </ContextMenuContent>
    </RailContextMenu>
  );
}
