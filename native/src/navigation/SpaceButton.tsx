import type { ReactNode } from "react";
import { View } from "react-native";
import { Press } from "../controls/Press";
import { CountBubble } from "../display/CountBubble";
import { Text } from "../display/Text";

/** The open Space at the start of the app's top bar. Pressing it switches to another, and the bubble counts what waits in those. */
export function SpaceButton({ face, name, waiting = 0, onPress }: { face: ReactNode; name: string; waiting?: number; onPress: () => void }) {
  return (
    <Press
      accessibilityLabel={waiting ? `${name}, ${waiting} waiting in your other Spaces` : name}
      accessibilityHint="Switches Space"
      hitSlop={6}
      wash="rounded-lg bg-control-active"
      className="min-h-9 max-w-44 shrink flex-row items-center gap-2.5 rounded-lg px-1"
      onPress={onPress}
    >
      <View>
        {face}
        <CountBubble count={waiting} className="-top-1.5 -right-1.5" />
      </View>
      <Text oneLine tone="bright" weight="semibold" className="min-w-0 shrink">{name}</Text>
    </Press>
  );
}
