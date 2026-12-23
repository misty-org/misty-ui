import { Children, type ReactNode } from "react";
import { View } from "react-native";
import { cn } from "../lib/class_names";
import { useLargeText } from "../lib/large_text";

/** Two buttons sharing a row, the way back first and the way on last. In large text they stack, with the way on on top. */
export function ButtonPair({ className, children }: { className?: string; children: ReactNode }) {
  const large = useLargeText();
  return (
    <View className={cn("gap-2", large ? "flex-col-reverse" : "flex-row", className)}>
      {Children.map(children, (button) => <View className={large ? undefined : "flex-1"}>{button}</View>)}
    </View>
  );
}
