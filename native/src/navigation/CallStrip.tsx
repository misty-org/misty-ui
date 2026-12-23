import type { ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Press } from "../controls/Press";
import { Text } from "../display/Text";
import { cn } from "../lib/class_names";

/** The call someone is in, over every other page. A touch goes back to it. */
export function CallStrip({
  title,
  line,
  waiting,
  onPress,
  children,
}: {
  title: string;
  /** How the call is doing. */
  line: string;
  /** It isn't connected yet, or is getting its connection back. */
  waiting?: boolean;
  onPress: () => void;
  /** The controls worth having everywhere: the microphone and Leave. */
  children: ReactNode;
}) {
  const { top } = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: top }} className="border-b-[0.5px] border-charcoal-border bg-charcoal-bg">
      <View className="min-h-12 flex-row items-center gap-2 pr-3 pl-2">
        <Press
          accessibilityLabel={`${title}, ${line}`}
          accessibilityHint="Goes back to the call"
          className="min-h-11 min-w-0 flex-1 flex-row items-center gap-2.5 rounded-lg px-2"
          onPress={onPress}
        >
          <View className={cn("size-2 rounded-full", waiting ? "bg-state-waiting" : "bg-state-done")} />
          <View className="min-w-0 flex-1">
            <Text oneLine tone="bright" weight="medium">{title}</Text>
            <Text oneLine size="caption" tone="muted">{line}</Text>
          </View>
        </Press>
        {children}
      </View>
    </View>
  );
}
