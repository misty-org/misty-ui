import { Image, View } from "react-native";
import { SvgXml } from "react-native-svg";
import { hashSeed } from "@misty-ui/shared/icons/botSprites";
import { cn } from "../lib/classNames";
import { hidden } from "../lib/hidden";
import { Text } from "./Text";

const sizes = {
  xs: { box: "size-5", text: "text-[10px] leading-[14px]" },
  sm: { box: "size-7", text: "text-caption" },
  md: { box: "size-9", text: "text-control" },
  lg: { box: "size-10", text: "text-body" },
  xl: { box: "size-18", text: "text-display" },
} as const;
const tones = [
  "bg-avatar-red",
  "bg-avatar-orange",
  "bg-avatar-yellow",
  "bg-avatar-green",
  "bg-avatar-blue",
  "bg-avatar-purple",
];

/** The ring someone chose for a face, just inside its edge. */
export function FaceRing({ color, big, tile }: { color?: string; big?: boolean; tile?: boolean }) {
  if (!color) return null;
  return <View pointerEvents="none" style={{ borderColor: color, borderWidth: big ? 4.5 : 2.25, borderRadius: tile ? undefined : 999 }} className={cn("absolute inset-0", tile && (big ? "rounded-[22px]" : "rounded-lg"))} />;
}

export type AvatarProps = {
  id: string;
  name: string;
  size?: keyof typeof sizes;
  /** Where their picture is, if they have one. */
  picture?: string;
  /** A drawn face as SVG, for someone without a picture. */
  art?: string;
  /** The ring they chose, as `#rrggbb`. */
  outline?: string;
};

/** A person's face: their picture, their drawn face, or their initial on a tone that is always theirs. */
export function Avatar({ id, name, size = "md", picture, art, outline }: AvatarProps) {
  const { box, text } = sizes[size];
  if (picture || art)
    return (
      <View {...hidden()} className={cn("overflow-hidden rounded-full bg-control-hover", box)}>
        {picture ? <Image source={{ uri: picture }} className="size-full" /> : <SvgXml xml={art!} width="100%" height="100%" />}
        <FaceRing color={outline} big={size === "xl"} />
      </View>
    );
  return (
    <View
      {...hidden()}
      className={cn("items-center justify-center rounded-full", box, tones[hashSeed(id) % tones.length])}
    >
      <Text allowFontScaling={false} weight="semibold" className={cn(text, "text-avatar-ink")}>
        {name.slice(0, 1).toUpperCase()}
      </Text>
      <FaceRing color={outline} big={size === "xl"} />
    </View>
  );
}
