import type { LucideIcon } from "lucide-react-native";
import { useWindowDimensions } from "react-native";
import { useThemeColor, type ThemeColor } from "../lib/theme";

export const iconSize = { detail: 15.75, standard: 18, leading: 21 } as const;

/** How large an icon is drawn beside text of the size set in iOS, up to twice its own. */
export function useIconSize(size: keyof typeof iconSize | number = "standard") {
  const { fontScale } = useWindowDimensions();
  return (typeof size === "number" ? size : iconSize[size]) * Math.min(2, Math.max(1, fontScale));
}

/** A Lucide icon in a theme color. It grows with the text beside it, up to twice its size. */
export function Icon({
  icon: Drawing,
  size = "standard",
  color = "cream",
}: {
  icon: LucideIcon;
  size?: keyof typeof iconSize | number;
  color?: ThemeColor;
}) {
  return <Drawing size={useIconSize(size)} color={useThemeColor(color)} strokeWidth={1.75} />;
}
