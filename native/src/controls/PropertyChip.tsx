import type { ReactNode } from "react";
import { Text } from "../display/Text";
import { cn } from "../lib/class_names";
import { Press } from "./Press";

export type PropertyChipProps = {
  /** What it sets, for VoiceOver: "Status". */
  label: string;
  /** What it is set to, or what pressing it would add. */
  value: string;
  mark?: ReactNode;
  tone?: "default" | "failed" | "waiting";
  /** Nothing is set yet, so its words are quiet. */
  empty?: boolean;
  /** Given for a filter: whether it is on. */
  selected?: boolean;
  onPress: () => void;
};

/** One small fact that can be changed, such as a task's status. They wrap in a row, all in the same neutral frame. */
export function PropertyChip({ label, value, mark, tone = "default", empty, selected, onPress }: PropertyChipProps) {
  return (
    <Press
      hitSlop={{ top: 5, bottom: 5 }}
      accessibilityRole={selected === undefined ? "button" : "checkbox"}
      accessibilityLabel={selected !== undefined ? value : empty ? `${label}, not set` : `${label}, ${value}`}
      accessibilityState={{ checked: selected }}
      wash="rounded-lg bg-control-hover"
      className={cn(
        "min-h-8 max-w-full flex-row items-center gap-1.5 rounded-lg border-[0.5px] px-2.5 py-1",
        selected ? "border-cream-muted bg-control-active" : "border-transparent bg-row-active",
      )}
      onPress={onPress}
    >
      {mark}
      <Text oneLine size="meta" weight="medium" tone={empty ? "muted" : selected ? "bright" : tone} className="shrink">{value}</Text>
    </Press>
  );
}
