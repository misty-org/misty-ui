import { View } from "react-native";
import { cn } from "../lib/class_names";

/** Finder's tag colors by its numbers, 1 to 7. Any other number is a label with no color. */
const fills = ["", "bg-tag-gray", "bg-tag-green", "bg-tag-purple", "bg-tag-blue", "bg-tag-yellow", "bg-tag-red", "bg-tag-orange"];

export type TagMark = { name: string; color: number };

/** One label's color, before its name. */
export function TagDot({ color, className }: { color: number; className?: string }) {
  return <View className={cn("size-2.5 rounded-full", fills[color] || "border border-cream-muted", className)} />;
}

/** An item's labels as up to three overlapping dots. VoiceOver reads their names. */
export function TagDots({ tags }: { tags: readonly TagMark[] }) {
  if (!tags.length) return null;
  const shown = tags.slice(0, 3);
  return (
    <View accessible accessibilityLabel={`Labels: ${tags.map((tag) => tag.name).join(", ")}`} className="flex-row items-center">
      {shown.map((tag, index) => (
        <View key={tag.name} className={cn("rounded-full", shown.length > 1 && "border-[1.5px] border-charcoal-bg", index > 0 && "-ml-1.5")}>
          <TagDot color={tag.color} />
        </View>
      ))}
    </View>
  );
}
