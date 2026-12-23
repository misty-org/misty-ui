import { Phone, type LucideIcon } from "lucide-react-native";
import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { Press, type PressProps } from "../controls/Press";
import { Text } from "../display/Text";
import { Icon } from "../icons/Icon";
import { cn } from "../lib/class_names";

/** A call's controls in one row under its `CallStage`. `CallLeave` comes last. */
export function CallBar({ children }: { children: ReactNode }) {
  return (
    <View accessibilityRole="toolbar" accessibilityLabel="Call controls" className="flex-row items-center justify-center gap-2.5 px-3 py-3">
      {children}
    </View>
  );
}

/** One of a call's own toggles. It fills while its thing is off, so being muted reads at a glance. */
export function CallControl({
  label,
  icon,
  off,
  on,
  small,
  disabled,
  ...props
}: Omit<PressProps, "children" | "wash" | "className"> & {
  /** What pressing it does now, such as "Mute". */
  label: string;
  icon: LucideIcon;
  /** The thing is off: muted, camera off. */
  off?: boolean;
  /** Something the person did that stays until they undo it, such as a raised hand. */
  on?: boolean;
  /** Among the rows of another page, not in a `CallBar`. */
  small?: boolean;
}) {
  const filled = off || on;
  return (
    <Press
      hitSlop={small ? 6 : 0}
      {...props}
      disabled={disabled}
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled), selected: filled }}
      wash={cn("rounded-full", filled ? "bg-cream-action-hover" : "bg-control-active")}
      className={cn("items-center justify-center rounded-full", small ? "size-8" : "size-12", filled ? "bg-cream-bright" : "bg-control-hover", disabled && "opacity-50")}
    >
      <Icon icon={icon} size={small ? "standard" : "leading"} color={filled ? "charcoal-bg" : "cream-bright"} />
    </Press>
  );
}

/** Hanging up: a phone laid on its side, as every call app ends a call. */
export function CallLeave({ label = "Leave", small, onPress }: { label?: string; small?: boolean; onPress: () => void }) {
  return (
    <Press
      accessibilityLabel={label}
      hitSlop={small ? 6 : 0}
      wash="rounded-full bg-control-active"
      className={cn("items-center justify-center rounded-full bg-danger", small ? "size-8" : "size-12")}
      onPress={onPress}
    >
      <View style={{ transform: [{ rotate: "135deg" }] }}>
        <Icon icon={Phone} size={small ? "standard" : "leading"} color="charcoal-bg" />
      </View>
    </Press>
  );
}

/** A row of reactions over a call's controls. It stays, so several can go one after another. */
export function CallReactions({
  reactions,
  onPick,
}: {
  reactions: readonly { emoji: string; label: string }[];
  onPick: (emoji: string) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0 }}
      contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}
      contentContainerClassName="px-3 pt-2"
    >
      {reactions.map(({ emoji, label }) => (
        <Press key={emoji} accessibilityLabel={label} className="size-11 items-center justify-center" onPress={() => onPick(emoji)}>
          <Text size="title">{emoji}</Text>
        </Press>
      ))}
    </ScrollView>
  );
}
