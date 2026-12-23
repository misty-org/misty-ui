import { View } from "react-native";
import { isRoleColor, mixedColor, roleColorNames, roleColorPresets } from "../../../src/display/role_colors";
import { cn } from "../lib/class_names";
import { useThemeColor } from "../lib/theme";

/** The colors a role is offered, for a `SwatchRow`. The first takes its color away. */
export const roleSwatches: { name: string; color?: string }[] = [
  { name: "No color" },
  ...roleColorPresets.map((color, index) => ({ name: roleColorNames[index]!, color })),
];

/** A role's color as a small round mark, before its name. */
export function RoleDot({ color = "", className }: { color?: string; className?: string }) {
  const known = isRoleColor(color);
  return <View style={known ? { backgroundColor: color } : undefined} className={cn("size-3 rounded-full", !known && "bg-cream-muted", className)} />;
}

/** The color of someone's name: their role's, mixed toward the theme's text so it stays readable. */
export function useRoleColor(color: string | undefined) {
  const text = useThemeColor("cream-bright");
  return color && isRoleColor(color) ? mixedColor(color, text, 0.78) : undefined;
}
