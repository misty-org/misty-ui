import * as Haptics from "expo-haptics";
import type { ReactNode } from "react";
import { View, type ViewProps } from "react-native";
import { Press } from "../controls/Press";
import { Text } from "../display/Text";
import { useIconSize } from "../icons/Icon";
import { cn } from "../lib/class_names";

/** The column every mark and face stands in, as wide as a task row's status mark, so all the words share one edge. */
function Gutter({ children }: { children: ReactNode }) {
  const size = useIconSize();
  return <View style={{ width: size, height: size }} className="items-center justify-center">{children}</View>;
}

/** Something that was changed, in one quiet sentence. `mark` shows what changed, never who by: faces are for comments. */
export function ActivityLine({ mark, name, text, when }: { mark: ReactNode; name: string; text: string; when: string }) {
  return (
    <View accessible accessibilityLabel={`${name} ${text}, ${when}`} className="flex-row gap-3 px-4 py-1">
      <View className="pt-px"><Gutter>{mark}</Gutter></View>
      <Text size="meta" tone="muted" className="min-w-0 flex-1">
        <Text size="meta">{name}</Text>
        {` ${text} · ${when}`}
      </Text>
    </View>
  );
}

/** Something that was said, among the changes: a small face and a name over the words. */
export function ActivityComment({
  face,
  name,
  when,
  spoken,
  active,
  children,
  onOpenPerson,
  onLongPress,
  ...accessibility
}: Pick<ViewProps, "accessibilityActions" | "onAccessibilityAction"> & {
  /** The sender's `xs` face. */
  face: ReactNode;
  name: string;
  when: string;
  /** The comment as VoiceOver reads it. */
  spoken: string;
  /** Being edited in the message box. */
  active?: boolean;
  children: ReactNode;
  onOpenPerson?: () => void;
  onLongPress: () => void;
}) {
  return (
    <Press
      scrolls
      accessible={false}
      wash="rounded-lg bg-row-hover"
      className={cn("mx-2 my-1 flex-row gap-3 rounded-lg px-2 py-2", active && "bg-row-hover")}
      onLongPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        onLongPress();
      }}
    >
      <View className="pt-0.5"><Gutter>
        <Press accessible={false} hitSlop={10} wash="rounded-full bg-control-active" onPress={onOpenPerson} onLongPress={onLongPress}>
          {face}
        </Press>
      </Gutter></View>
      <View accessible accessibilityLabel={spoken} {...accessibility} className="min-w-0 flex-1 gap-0.5">
        <View className="flex-row items-baseline gap-1.5">
          <Text oneLine tone="bright" weight="semibold" className="shrink" onPress={onOpenPerson}>{name}</Text>
          <Text size="meta" tone="muted">{when}</Text>
        </View>
        {children}
      </View>
    </Press>
  );
}
