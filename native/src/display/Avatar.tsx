import { Image, View } from "react-native";
import { hashSeed } from "../../../src/icons/bot_sprites";
import { cn } from "../lib/class_names";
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

export type AvatarProps = {
  id: string;
  name: string;
  size?: keyof typeof sizes;
  /** Where their picture is, if they have one. */
  picture?: string;
};

/** A person's face. Without a picture it is their initial on a tone that is always theirs. */
export function Avatar({ id, name, size = "md", picture }: AvatarProps) {
  if (picture)
    return <Image {...hidden()} source={{ uri: picture }} className={cn("rounded-full bg-control-hover", sizes[size].box)} />;
  return (
    <View
      {...hidden()}
      className={cn("items-center justify-center rounded-full", sizes[size].box, tones[hashSeed(id) % tones.length])}
    >
      <Text allowFontScaling={false} weight="semibold" className={cn(sizes[size].text, "text-avatar-ink")}>
        {name.slice(0, 1).toUpperCase()}
      </Text>
    </View>
  );
}
