import * as Haptics from "expo-haptics";
import type { LucideIcon } from "lucide-react-native";
import { ArrowBigUp, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronUp, Command, Option } from "lucide-react-native";
import { useEffect, useRef } from "react";
import { View } from "react-native";
import { Text } from "../display/Text";
import { Icon } from "../icons/Icon";
import { Press } from "./Press";

export type ModifierKey = "meta" | "ctrl" | "alt" | "shift";
export type ArrowKey = "left" | "up" | "down" | "right";

const modifiers: Record<ModifierKey, { sign: LucideIcon; word: string; spoken: string }> = {
  meta: { sign: Command, word: "cmd", spoken: "Command" },
  ctrl: { sign: ChevronUp, word: "ctrl", spoken: "Control" },
  alt: { sign: Option, word: "alt", spoken: "Option" },
  shift: { sign: ArrowBigUp, word: "shift", spoken: "Shift" },
};
const arrows: [ArrowKey, LucideIcon, string][] = [
  ["left", ArrowLeft, "Left"],
  ["up", ArrowUp, "Up"],
  ["down", ArrowDown, "Down"],
  ["right", ArrowRight, "Right"],
];

/** A key a phone's keyboard doesn't have, for an `EditBar`. */
export function KeyCap({
  label,
  icon,
  spoken,
  held,
  repeats,
  onPress,
}: {
  label?: string;
  icon?: LucideIcon;
  /** What a screen reader says. */
  spoken: string;
  /** `once` is held for the next key, and `kept` until it is tapped again. */
  held?: "once" | "kept";
  /** Goes on for as long as a finger is on it, as on a keyboard. */
  repeats?: boolean;
  onPress: () => void;
}) {
  const again = useRef<ReturnType<typeof setInterval>>(undefined);
  const press = useRef(onPress);
  useEffect(() => void (press.current = onPress));
  const stop = () => clearInterval(again.current);
  useEffect(() => stop, []);
  return (
    <Press
      accessibilityLabel={spoken}
      accessibilityState={{ selected: Boolean(held) }}
      accessibilityValue={held === "kept" ? { text: "Locked" } : undefined}
      // Up and down only, so that neighbors never answer for each other.
      hitSlop={{ top: 5, bottom: 5 }}
      wash="rounded-lg bg-control-active"
      className={`min-h-9 min-w-9 items-center justify-center rounded-lg px-2 ${held ? "bg-control-active" : ""}`}
      onPressIn={() => void Haptics.selectionAsync()}
      onPress={onPress}
      {...(repeats
        ? {
            delayLongPress: 350,
            onLongPress: () => {
              stop();
              press.current();
              again.current = setInterval(() => press.current(), 60);
            },
            onPressOut: stop,
          }
        : undefined)}
    >
      {icon ? <Icon icon={icon} /> : <Text mono tone={held ? "bright" : "default"}>{label}</Text>}
      {held === "kept" ? <View className="absolute bottom-1 h-0.5 w-3 rounded-full bg-cream" /> : null}
    </Press>
  );
}

/** The keys that change what the next one does. One tap holds a key for the next one, and a second keeps it held. */
export function ModifierKeys({
  keys,
  signs,
  held,
  onTap,
}: {
  keys: readonly ModifierKey[];
  /** Shows the signs on Apple's keyboards instead of words. */
  signs?: boolean;
  held: Partial<Record<ModifierKey, "once" | "kept">>;
  onTap: (key: ModifierKey) => void;
}) {
  return (
    <View className="flex-row items-center">
      {keys.map((key) => {
        const { sign, word, spoken } = modifiers[key];
        return (
          <KeyCap key={key} label={word} icon={signs ? sign : undefined} spoken={!signs && key === "alt" ? "Alt" : spoken} held={held[key]} onPress={() => onTap(key)} />
        );
      })}
    </View>
  );
}

/** The four arrows, which go on while they are held down. */
export function ArrowKeys({ onPress }: { onPress: (key: ArrowKey) => void }) {
  return (
    <View className="flex-row items-center">
      {arrows.map(([key, icon, spoken]) => <KeyCap key={key} icon={icon} spoken={spoken} repeats onPress={() => onPress(key)} />)}
    </View>
  );
}
