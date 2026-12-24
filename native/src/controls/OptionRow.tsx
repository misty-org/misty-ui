import type { ReactNode } from "react";
import { View } from "react-native";
import { Text } from "../display/Text";
import { cn } from "../lib/class_names";
import { useLargeText } from "../lib/large_text";
import { CheckMark } from "./CheckMark";
import { Press } from "./Press";

/** The radio bullet at the end of a choice. */
export function MenuBullet({ selected }: { selected: boolean }) {
  return (
    <View className={cn("size-4 items-center justify-center rounded-full border", selected ? "border-cream-bright" : "border-cream-muted")}>
      {selected ? <View className="size-2 rounded-full bg-cream-bright" /> : null}
    </View>
  );
}

export type OptionRowProps = {
  label: string;
  /** What it means, under the label. */
  line?: string;
  /** A glyph, a face or a mark before the words. */
  mark?: ReactNode;
  /** A quiet word at the row's end. */
  detail?: string;
  /** Given for a choice: whether it is picked. */
  selected?: boolean;
  /** Several can be picked at once, so it ends in a box and not a bullet. */
  many?: boolean;
  danger?: boolean;
  disabled?: boolean;
  onPress: () => void;
};

/** One row of a sheet: something to do, or a choice to pick. */
export function OptionRow({ label, line, mark, detail, selected, many, danger, disabled, onPress }: OptionRowProps) {
  const choice = selected !== undefined;
  // Beside a large detail, the label would have no room.
  const stacks = useLargeText();
  const beside = Boolean(detail) && !stacks;
  return (
    <Press
      scrolls
      disabled={disabled}
      accessibilityRole={choice ? (many ? "checkbox" : "radio") : "button"}
      accessibilityLabel={[label, detail, line].filter(Boolean).join(", ")}
      accessibilityState={{ checked: selected, disabled }}
      wash="rounded-lg bg-charcoal-hover"
      className={cn("mx-2 min-h-11 flex-row items-center gap-3 rounded-lg px-2.5 py-1", disabled && "opacity-50")}
      onPress={onPress}
    >
      {mark}
      {/* A long detail goes on below before it squeezes the label. */}
      <View className={beside ? "max-w-[68%] shrink-0" : "min-w-0 flex-1"}>
        <Text className={cn(danger && "text-danger")}>{label}</Text>
        {line ? <Text size="meta" tone="muted">{line}</Text> : null}
        {detail && stacks ? <Text size="meta" tone="muted">{detail}</Text> : null}
      </View>
      {beside ? <Text size="meta" tone="muted" className="min-w-0 flex-1 text-right">{detail}</Text> : null}
      {choice ? many ? <CheckMark checked={selected} /> : <MenuBullet selected={selected} /> : null}
    </Press>
  );
}
