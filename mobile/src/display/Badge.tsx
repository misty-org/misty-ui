import type { ReactNode } from "react";
import { View } from "react-native";
import type { ItemTone } from "@misty-ui/shared/icons/itemTones";
import { cn } from "../lib/classNames";
import { Text } from "./Text";

export type { ItemTone };

const tones: Record<ItemTone, { box: string; text: string }> = {
  blue: { box: "bg-tone-blue/14", text: "text-tone-blue" },
  red: { box: "bg-tone-red/14", text: "text-tone-red" },
  green: { box: "bg-tone-green/14", text: "text-tone-green" },
  orange: { box: "bg-tone-orange/14", text: "text-tone-orange" },
  violet: { box: "bg-tone-violet/14", text: "text-tone-violet" },
  pink: { box: "bg-tone-pink/14", text: "text-tone-pink" },
  amber: { box: "bg-tone-amber/14", text: "text-tone-amber" },
  teal: { box: "bg-tone-teal/14", text: "text-tone-teal" },
  sand: { box: "bg-tone-sand/14", text: "text-tone-sand" },
};

/** A word or two about how something stands, or a label on it. */
export function Badge({ label, tone, mark, className }: { label: string; tone?: ItemTone; mark?: ReactNode; className?: string }) {
  const look = tone ? tones[tone] : { box: "bg-control-hover", text: "text-cream-muted" };
  return (
    <View className={cn("max-w-full flex-row items-center gap-1 self-start rounded-md px-1.5 py-0.5", look.box, className)}>
      {mark}
      <Text oneLine size="caption" weight="medium" tone={null} className={cn("shrink", look.text)}>{label}</Text>
    </View>
  );
}
