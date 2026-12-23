import type { ReactNode } from "react";
import { cn } from "../lib/class_names";
import { Press } from "./Press";

/** One of many small pictures where one is picked, such as a face. They wrap in a `flex-row flex-wrap`. */
export function ChoiceTile({ label, selected, onPress, children }: { label: string; selected: boolean; onPress: () => void; children: ReactNode }) {
  return (
    <Press
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      wash="rounded-xl bg-control-active"
      className={cn("size-12 items-center justify-center rounded-xl", selected && "bg-control-hover")}
      onPress={onPress}
    >
      {children}
    </Press>
  );
}
