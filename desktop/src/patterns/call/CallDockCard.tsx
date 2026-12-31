import type { ReactNode } from "react";
import { PhoneCall } from "lucide-react";
import { IconButton } from "../../controls/IconButton";
import { CompactControls } from "../../controls/RowContext";
import { useAudioRail } from "./RailAudioControls";

import { Pressable } from "../../controls/Pressable";
import { StateMark } from "../../display/StateMark";
import { Surface } from "../../display/Surface";
import { Text } from "../../display/Text";

export type CallDockCardProps = {
  /** Where the call is: the channel's or the person's name. It leads the card, bright. */
  title: string;
  /** One muted line on how the call stands ("Voice connected", "Connecting", "Reconnecting"). */
  line: string;
  /** `connected` shows the green dot; `waiting` the amber one while it connects or reconnects. */
  state: "connected" | "waiting";
  /** Opens the call's own page. */
  onOpen: () => void;
  /**
   * The call's buttons, in one row under the title: quiet IconButtons (camera, screen share),
   * `CallReactions quiet`, then `CallLeave quiet` last. The microphone and deafen stay in the
   * profile row under the card, never here.
   */
  children: ReactNode;
};

/**
 * The call the person is in, as one card of its own at the sidebar's foot, above the profile row's
 * card and never inside it, as Discord's voice panel sits: the dot and where the call is, bright, over one muted line on how it stands
 * (pressing them opens the call), then the call's own buttons in one row, each in an equal share
 * of it, Leave last and quiet. It sits on the faint group fill with the 14px corners, the same as
 * the music players stacked above it (`MediaPlayerCard` in a faint Surface), so the two read as
 * one family and never overlap; it draws no hairline above itself. The microphone and deafen live
 * only in the profile row. A call in full is `CallStage` and `CallBar`.
 *
 * ```tsx
 * <CallDockCard title="ngerz only" line="Voice connected" state="connected" onOpen={open}>
 *   <IconButton label="Turn camera on" aria-pressed={false} onClick={toggleCamera}><Video /></IconButton>
 *   <CallLeave quiet onClick={leave} />
 * </CallDockCard>
 * ```
 */
export function CallDockCard({ title, line, state, onOpen, children }: CallDockCardProps) {
  const rail = useAudioRail();
  if (rail) return (
    <div role="group" aria-label={`Call: ${title}`} data-slot="rail-call-controls"
      className="scrollbar-none flex max-h-[40dvh] flex-col items-center gap-0.5 overflow-y-auto">
      <CompactControls>
        <IconButton label={`Return to call, ${title}, ${line}`} onClick={onOpen}
          className={state==="connected"?"text-tone-green":"text-tone-amber"}>
          <PhoneCall/>
        </IconButton>
        {children}
      </CompactControls>
    </div>
  );
  return (
    <Surface
      as="section"
      tone="card"
      edge="hairline"
      radius="xl"
      aria-label={`Call: ${title}`}
      data-slot="call-dock-card"
      className="grid min-w-0 gap-0.5 p-1 shadow-sm"
    >
      <Pressable
        wash="row"
        onClick={onOpen}
        className="flex min-w-0 items-center gap-2.5 rounded-lg px-2.5 py-1.5"
      >
        <StateMark kind={state === "connected" ? "online" : "waiting"} label={line} />
        <span className="grid min-w-0 flex-1">
          <Text size="control" weight="medium" tone="bright">
            {title}
          </Text>
          <Text size="meta" tone="muted">
            {line}
          </Text>
        </span>
      </Pressable>
      <div
        role="group"
        aria-label="Call controls"
        className="grid min-w-0 auto-cols-fr grid-flow-col place-items-center pb-0.5"
      >
        {children}
      </div>
    </Surface>
  );
}
