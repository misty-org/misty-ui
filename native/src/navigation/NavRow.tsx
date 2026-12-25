import { ChevronDown, ChevronRight } from "lucide-react-native";
import type { ReactNode } from "react";
import { View } from "react-native";
import { Press } from "../controls/Press";
import { CountMark } from "../display/CountMark";
import { Text } from "../display/Text";
import { Icon } from "../icons/Icon";
import { cn } from "../lib/class_names";

export type NavRowProps = {
  /** A glyph or a face. Both sit in the same column, so names line up down the list. */
  mark: ReactNode;
  label: string;
  unread?: number;
  /** Its notifications are off: the row dims and shows no count. */
  muted?: boolean;
  /** What else VoiceOver says, such as whether someone is online. */
  hint?: string;
  /** What sits at its end in place of a count, such as who is in a voice channel. */
  end?: ReactNode;
  /** Its page is open beside the list. */
  active?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
};

/** One place in a list of them, such as a channel or a person. Unread, its name brightens. */
export function NavRow({ mark, label, unread = 0, muted, hint, end, active, onPress, onLongPress }: NavRowProps) {
  const waiting = muted ? 0 : unread;
  return (
    <Press
      scrolls
      accessibilityLabel={[label, hint, waiting ? `${waiting} unread` : "", muted ? "muted" : ""].filter(Boolean).join(", ")}
      active={active}
      wash="rounded-lg bg-row-active"
      className={cn("mx-2 min-h-10 flex-row items-center gap-3 rounded-lg px-2 py-1", muted && "opacity-55")}
      onPress={onPress}
      onLongPress={onLongPress}
    >
      <View className="w-6 items-center">{mark}</View>
      <Text oneLine tone={waiting ? "bright" : "default"} weight={waiting ? "medium" : "normal"} className="min-w-0 flex-1">
        {label}
      </Text>
      {end ?? <CountMark count={waiting} />}
    </Press>
  );
}

/** A named group of NavRows that folds. Its caller keeps unread rows in view while it is folded. */
export function NavGroup({
  title,
  open,
  onToggle,
  onLongPress,
  end,
  children,
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
  onLongPress?: () => void;
  /** Its own control, such as one that adds to it. */
  end?: ReactNode;
  children: ReactNode;
}) {
  return (
    <View className="pt-2">
      <View className="mx-2 flex-row items-center justify-between">
        <Press
          scrolls
          accessibilityLabel={title}
          accessibilityState={{ expanded: open }}
          wash="rounded-md bg-row-active"
          className="min-h-8 shrink flex-row items-center gap-1 rounded-md px-2"
          onPress={onToggle}
          onLongPress={onLongPress}
        >
          <Text size="meta" tone="muted" weight="medium">{title}</Text>
          <Icon icon={open ? ChevronDown : ChevronRight} size="detail" color="cream-muted" />
        </Press>
        {end ? <View className="-my-1">{end}</View> : null}
      </View>
      {children}
    </View>
  );
}
