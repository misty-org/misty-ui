import type { ReactNode } from "react";
import { View } from "react-native";
import { Text } from "../display/Text";
import { cn } from "../lib/class_names";
import { useLargeText } from "../lib/large_text";

/** Before joining a call, in a `BottomSheet`: who is there, and the way in. */
export function CallLobby({
  preview,
  faces,
  line,
  controls,
  action,
}: {
  /** The person's own camera as a `CallTile`, only while it is on. */
  preview?: ReactNode;
  /** Who is there now. */
  faces?: ReactNode;
  /** Who is there, in words. */
  line: string;
  /** The microphone and the camera, as `CallControl`s. */
  controls: ReactNode;
  /** Join, as a large primary `Button`. */
  action: ReactNode;
}) {
  const stacks = useLargeText();
  return (
    <View className="gap-4 px-4 pt-3">
      {preview ? <View className="aspect-[4/3]">{preview}</View> : null}
      {faces ? <View className="items-center pt-2">{faces}</View> : null}
      <Text tone="muted" className="text-center">{line}</Text>
      <View className={cn("gap-2.5 pt-1", stacks ? "items-stretch" : "flex-row items-center")}>
        <View className={cn("flex-row gap-2.5", stacks && "justify-center")}>{controls}</View>
        <View className={stacks ? undefined : "min-w-0 flex-1"}>{action}</View>
      </View>
    </View>
  );
}
