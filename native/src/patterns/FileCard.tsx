import type { ReactNode } from "react";
import { View } from "react-native";
import { Press } from "../controls/Press";
import { FileKindMark, type FileKind } from "../display/FileKindMark";
import { Text } from "../display/Text";
import { cn } from "../lib/class_names";

export type FileCardProps = {
  kind: FileKind;
  /** The kind in a word, for VoiceOver. */
  kindName: string;
  name: string;
  line: string;
  /** A picture of the file that fills the card's top. Without one, its kind is shown there. */
  cover?: ReactNode;
  className?: string;
  onPress: () => void;
  onLongPress?: () => void;
};

/** A file as a picture of its first page, with its name under it. */
export function FileCard({ kind, kindName, name, line, cover, className, onPress, onLongPress }: FileCardProps) {
  return (
    <Press
      scrolls
      accessibilityLabel={`${name}, ${kindName}, ${line}`}
      wash="rounded-xl bg-row-active"
      className={cn("rounded-xl p-1.5", className)}
      onPress={onPress}
      onLongPress={onLongPress}
    >
      <View className="aspect-[4/3] items-center justify-center overflow-hidden rounded-lg border-[0.5px] border-charcoal-border-strong bg-row-hover">
        {cover ?? <FileKindMark kind={kind} />}
      </View>
      <View className="flex-row items-center gap-1.5 px-0.5 pt-1.5">
        <FileKindMark bare kind={kind} />
        <Text oneLine size="meta" weight="medium" className="min-w-0 flex-1">{name}</Text>
      </View>
      <Text oneLine size="caption" tone="muted" className="px-0.5">{line}</Text>
    </Press>
  );
}
