import type { ReactNode } from "react";
import { View, type ViewProps } from "react-native";
import { Press } from "../controls/Press";
import { CountMark } from "../display/CountMark";
import { useRoleColor } from "../display/RoleDot";
import { Text } from "../display/Text";
import { cn } from "../lib/class_names";

export type ChatRowProps = Pick<ViewProps, "accessibilityRole" | "accessibilityState" | "accessibilityActions" | "onAccessibilityAction"> & {
  /** Their face, 36pt wide. */
  face: ReactNode;
  name: string;
  /** Their role's color, for the name. */
  nameColor?: string;
  /** What was said last, or a line about them. */
  line?: string;
  when?: string;
  unread?: number;
  muted?: boolean;
  /** What else VoiceOver says, such as what is at the end. */
  hint?: string;
  /** Something other than a count at the end, such as a check. */
  end?: ReactNode;
  /** Its page is open beside the list. */
  active?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
};

/** A person or a group in a list: their face, name and a line under it. */
export function ChatRow({ face, name, nameColor, line, when, unread = 0, muted, hint, end, active, ...press }: ChatRowProps) {
  const waiting = muted ? 0 : unread;
  const tint = useRoleColor(nameColor);
  return (
    <Press
      scrolls
      accessibilityLabel={[name, line, when, hint, waiting ? `${waiting} unread` : "", muted ? "muted" : ""].filter(Boolean).join(", ")}
      // With nothing to open it is only a line in a list.
      accessibilityRole={press.onPress ? "button" : "text"}
      wash={press.onPress ? "rounded-lg bg-row-active" : ""}
      active={active}
      className={cn("mx-2 min-h-12 flex-row items-center gap-3 rounded-lg px-2 py-1.5", muted && "opacity-55")}
      {...press}
    >
      {face}
      <View className="min-w-0 flex-1">
        <View className="flex-row items-baseline gap-2">
          <Text oneLine tone={waiting ? "bright" : "default"} weight={waiting ? "semibold" : "medium"} className="min-w-0 flex-1" style={tint ? { color: tint } : undefined}>{name}</Text>
          {when ? <Text size="caption" tone="muted">{when}</Text> : null}
        </View>
        {line || waiting ? (
          <View className="flex-row items-center gap-2">
            <Text oneLine size="meta" tone={waiting ? "default" : "muted"} className="min-w-0 flex-1">{line}</Text>
            <CountMark count={waiting} />
          </View>
        ) : null}
      </View>
      {end}
    </Press>
  );
}
