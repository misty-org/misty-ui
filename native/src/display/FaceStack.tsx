import type { ReactNode } from "react";
import { View } from "react-native";
import { cn } from "../lib/class_names";
import { Text } from "./Text";

/** A few small faces overlapping, then how many more there are. A `speaking` face is ringed. */
export function FaceStack({
  faces,
  label,
  most = 3,
}: {
  faces: readonly { id: string; face: ReactNode; speaking?: boolean }[];
  /** Who they are, for VoiceOver. */
  label: string;
  most?: number;
}) {
  if (!faces.length) return null;
  const more = faces.length - most;
  return (
    <View accessible accessibilityLabel={label} className="flex-row items-center">
      {faces.slice(0, most).map(({ id, face, speaking }, index) => (
        <View
          key={id}
          className={cn("rounded-full border-[1.5px]", speaking ? "border-state-done" : "border-charcoal-bg")}
          style={{ marginLeft: index ? -7 : 0 }}
        >
          {face}
        </View>
      ))}
      {more > 0 ? <Text size="caption" tone="muted" className="ml-1 tabular-nums">+{more}</Text> : null}
    </View>
  );
}
