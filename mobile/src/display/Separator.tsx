import { View } from "react-native";
import { cn } from "../lib/classNames";
import { hidden } from "../lib/hidden";
import { Text } from "./Text";

/** A hairline between two parts of a page. With a `label`, such as "or", the word stands in the middle of it. */
export function Separator({ label, className }: { label?: string; className?: string }) {
  const rule = <View className="h-px flex-1 bg-charcoal-border-strong" />;
  return (
    <View {...hidden()} className={cn("flex-row items-center gap-3", className)}>
      {rule}
      {label ? <Text size="meta" tone="muted">{label}</Text> : null}
      {label ? rule : null}
    </View>
  );
}
