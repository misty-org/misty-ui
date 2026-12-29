import { View } from "react-native";
import { cn } from "../lib/class_names";
import { Text } from "./Text";

/** How many things wait in a place, over the corner of its glyph or face. Nothing at zero. What it is on says the number to VoiceOver. */
export function CountBubble({ count = 0, className }: { count?: number; /** Where on it. */ className: string }) {
  if (count <= 0) return null;
  return (
    <View className={cn("absolute h-4 min-w-4 items-center justify-center rounded-full bg-charcoal-active px-1", className)}>
      <Text allowFontScaling={false} weight="semibold" className="text-[11px] leading-[14px] tabular-nums text-cream-bright">
        {count > 99 ? "99+" : count}
      </Text>
    </View>
  );
}
