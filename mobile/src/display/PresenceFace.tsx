import { useId, type ReactNode } from "react";
import { View } from "react-native";
import Svg, { Circle, Mask, Rect } from "react-native-svg";
import { useThemeColor, type ThemeColor } from "../lib/theme";

export type Presence = "online" | "idle" | "dnd" | "working" | "offline";

const colors: Record<Exclude<Presence, "offline">, ThemeColor> = {
  online: "state-done",
  idle: "state-waiting",
  dnd: "state-failed",
  working: "state-working",
};
export const presenceNames: Record<Presence, string> = {
  online: "Online",
  idle: "Idle",
  dnd: "Do not disturb",
  working: "Working",
  offline: "Offline",
};

/** Each status is its own shape as well as its color, so it reads without color. */
function PresenceShape({ presence, size }: { presence: Exclude<Presence, "offline">; size: number }) {
  const mask = useId();
  const cut =
    presence === "idle" ? (
      <Circle cx="2.6" cy="2.6" r="3.6" fill="black" />
    ) : presence === "dnd" ? (
      <Rect x="2.2" y="4.35" width="5.6" height="1.3" rx="0.65" fill="black" />
    ) : null;
  return (
    <Svg viewBox="0 0 10 10" width={size} height={size}>
      {cut ? (
        <Mask id={mask}>
          <Rect width="10" height="10" fill="white" />
          {cut}
        </Mask>
      ) : null}
      <Circle cx="5" cy="5" r="5" fill={useThemeColor(colors[presence])} mask={cut ? `url(#${mask})` : undefined} />
    </Svg>
  );
}

/** Someone's status on the corner of their face, set off from it by a ring of the page's color. */
export function PresenceFace({
  presence = "offline",
  size,
  children,
}: {
  presence?: Presence;
  /** How wide the face is. */
  size: number;
  children: ReactNode;
}) {
  if (presence === "offline") return children;
  const dot = Math.max(8, Math.round(size * 0.28));
  return (
    <View>
      {children}
      <View className="absolute rounded-full bg-charcoal-bg p-[2px]" style={{ right: -2, bottom: -2 }}>
        <PresenceShape presence={presence} size={dot} />
      </View>
    </View>
  );
}
