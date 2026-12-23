import * as Haptics from "expo-haptics";
import { CornerUpRight, MessagesSquare } from "lucide-react-native";
import type { ReactNode } from "react";
import { View, type ViewProps } from "react-native";
import { Press } from "../controls/Press";
import { useRoleColor } from "../display/RoleDot";
import { Text } from "../display/Text";
import { Icon } from "../icons/Icon";
import { cn } from "../lib/class_names";

export type ChannelMessageProps = Pick<ViewProps, "accessibilityActions" | "onAccessibilityAction"> & {
  /** The sender's face at 40pt. Not drawn when `grouped`. */
  avatar: ReactNode;
  name: string;
  /** Their role's color, for the name. */
  nameColor?: string;
  time: string;
  /** The message as VoiceOver reads it. */
  spoken: string;
  /** Folds under the sender's message before it: no face, name or time. */
  grouped?: boolean;
  /** Names the person reading. */
  mentioned?: boolean;
  /** Being answered or edited in the message box. */
  active?: boolean;
  reply?: ReactNode;
  /** What hangs off the words: reactions and a thread's replies. */
  after?: ReactNode;
  children: ReactNode;
  onOpenPerson?: () => void;
  onLongPress?: () => void;
};

/** One message in a channel, a person's or an agent's. Its tools open on a long press. */
export function ChannelMessage({
  avatar,
  name,
  nameColor,
  time,
  spoken,
  grouped,
  mentioned,
  active,
  reply,
  after,
  children,
  onOpenPerson,
  onLongPress,
  ...accessibility
}: ChannelMessageProps) {
  const tint = useRoleColor(nameColor);
  return (
    <Press
      scrolls
      accessible={false}
      wash="rounded-lg bg-row-hover"
      className={cn("mx-2 rounded-lg px-2", grouped ? "py-0.5" : "mt-2 py-1", active && "bg-row-hover")}
      onLongPress={
        onLongPress &&
        (() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          onLongPress();
        })
      }
    >
      {mentioned ? (
        <>
          <View className="absolute inset-0 rounded-lg bg-state-waiting opacity-[0.08]" />
          <View className="absolute top-1.5 bottom-1.5 left-0 w-0.5 rounded-full bg-state-waiting" />
        </>
      ) : null}
      {reply}
      <View className="flex-row gap-3">
        <View className="w-9">
          {grouped ? null : (
            <Press accessible={false} wash="rounded-full bg-control-active" className="pt-0.5" onPress={onOpenPerson} onLongPress={onLongPress}>
              {avatar}
            </Press>
          )}
        </View>
        <View className="min-w-0 flex-1">
          <View accessible accessibilityLabel={spoken} {...accessibility}>
            {grouped ? null : (
              <View className="flex-row items-baseline gap-2">
                <Text oneLine size="body" tone="bright" weight="semibold" className="shrink" style={tint ? { color: tint } : undefined} onPress={onOpenPerson}>{name}</Text>
                <Text size="caption" tone="muted">{time}</Text>
              </View>
            )}
            {children}
          </View>
          {after ? <View className="items-start gap-1 pt-1.5 pb-1">{after}</View> : null}
        </View>
      </View>
    </Press>
  );
}

/** The line over a message that answers another. Pressing it brings the original into view. */
export function ChannelReply({ avatar, name, text, onPress }: { avatar?: ReactNode; name?: string; text: string; onPress?: () => void }) {
  return (
    <Press
      disabled={!onPress}
      accessibilityLabel={name ? `Answers ${name}: ${text}` : text}
      wash="rounded-md bg-row-active"
      className="flex-row items-center gap-1.5 rounded-md pb-0.5"
      onPress={onPress}
    >
      <View className="w-9 items-end">
        <Icon icon={CornerUpRight} size="detail" color="cream-muted" />
      </View>
      {avatar}
      {name ? <Text size="caption" weight="medium" className="shrink-0">{name}</Text> : null}
      <Text oneLine size="caption" tone="muted" className="min-w-0 flex-1">{text}</Text>
    </Press>
  );
}

/** One reaction and how many gave it, filled when the reader is one of them. */
export function ReactionChip({ emoji, count, mine, onToggle }: { emoji: string; count: number; mine: boolean; onToggle: () => void }) {
  return (
    <Press
      hitSlop={{ top: 5, bottom: 5 }}
      accessibilityLabel={`${emoji}, ${count} ${count === 1 ? "reaction" : "reactions"}`}
      accessibilityState={{ selected: mine }}
      wash="rounded-md bg-control-hover"
      className={cn(
        "min-h-7 flex-row items-center gap-1.5 rounded-md border-[0.5px] px-2",
        mine ? "border-cream-muted bg-control-active" : "border-transparent bg-row-active",
      )}
      onPress={() => {
        void Haptics.selectionAsync();
        onToggle();
      }}
    >
      <Text>{emoji}</Text>
      <Text size="meta" weight="medium" tone={mine ? "bright" : "default"} className="tabular-nums">{count}</Text>
    </Press>
  );
}

/** How many replies a message's thread has. Pressing it opens the thread. */
export function ThreadRepliesButton({ count, faces, onPress }: { count: number; faces?: ReactNode; onPress: () => void }) {
  return (
    <Press
      hitSlop={{ top: 5, bottom: 5 }}
      accessibilityLabel={`${count} ${count === 1 ? "reply" : "replies"}`}
      wash="rounded-md bg-control-hover"
      className="-ml-1 min-h-7 flex-row items-center gap-1.5 rounded-md px-1"
      onPress={onPress}
    >
      {faces ?? <Icon icon={MessagesSquare} size="detail" color="cream-bright" />}
      <Text size="meta" weight="medium" tone="bright">{`${count} ${count === 1 ? "reply" : "replies"}`}</Text>
    </Press>
  );
}
