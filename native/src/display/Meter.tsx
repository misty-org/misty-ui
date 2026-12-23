import { View } from "react-native";
import { cn } from "../lib/class_names";
import { Text } from "./Text";

/** How much of something is used, as a thin bar with its words over it. */
export function Meter({ label, value, share, className }: { label: string; value: string; /** From 0 to 1. */ share: number; className?: string }) {
  const full = Math.min(1, Math.max(0, share));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(full * 100), text: value }}
      className={cn("gap-2", className)}
    >
      <View className="flex-row flex-wrap items-baseline justify-between gap-x-3">
        <Text>{label}</Text>
        <Text size="meta" tone="muted" className="tabular-nums">{value}</Text>
      </View>
      <View className="h-1.5 overflow-hidden rounded-full bg-control-hover">
        <View style={{ width: `${full * 100}%` }} className={cn("h-full rounded-full", full >= 0.9 ? "bg-tone-red" : full >= 0.75 ? "bg-tone-amber" : "bg-cream-muted")} />
      </View>
    </View>
  );
}
