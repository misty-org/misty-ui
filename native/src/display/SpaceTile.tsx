import { Image, View } from "react-native";
import { cn } from "../lib/class_names";
import { hidden } from "../lib/hidden";
import { useThemeColor } from "../lib/theme";
import { FaceRing } from "./Avatar";
import { Text } from "./Text";

const sizes = {
  sm: { box: "size-7 rounded-lg", text: "text-[11px] leading-[15px]" },
  md: { box: "size-9 rounded-lg", text: "text-meta" },
  xl: { box: "size-18 rounded-[22px]", text: "text-title" },
} as const;

export type SpaceTileProps = {
  /** Up to two letters, for a Space without a picture. */
  initials: string;
  tone: "blue" | "teal" | "violet" | "orange" | "pink" | "green" | "amber" | "red";
  picture?: string;
  /** The ring its people chose, as `#rrggbb`. */
  outline?: string;
  size?: keyof typeof sizes;
};

/** A Space's face, as a tile so it is never taken for a person. */
export function SpaceTile({ initials, tone, picture, outline, size = "sm" }: SpaceTileProps) {
  const { box, text } = sizes[size];
  const color = useThemeColor(`tone-${tone}`);
  return (
    <View
      {...hidden()}
      style={picture ? undefined : { backgroundColor: color }}
      className={cn("items-center justify-center overflow-hidden", picture && "bg-control-hover", box)}
    >
      {picture ? (
        <Image source={{ uri: picture }} className="size-full" />
      ) : (
        <Text allowFontScaling={false} weight="semibold" className={cn(text, "text-avatar-ink")}>{initials}</Text>
      )}
      {outline ? <FaceRing tile color={outline} big={size === "xl"} /> : <View pointerEvents="none" className={cn("absolute inset-0 border-[0.5px] border-charcoal-border-strong", size === "xl" ? "rounded-[22px]" : "rounded-lg")} />}
    </View>
  );
}
