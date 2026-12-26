import type { ReactNode } from "react";
import { View } from "react-native";
import { CheckMark } from "../controls/CheckMark";
import { Press } from "../controls/Press";
import { FileKindMark, type FileMarkKind } from "../display/FileKindMark";
import { Text } from "../display/Text";
import { cn } from "../lib/class_names";

export type FileCardProps = {
  kind: FileMarkKind;
  /** The kind in a word, for VoiceOver. */
  kindName: string;
  name: string;
  /** The emoji someone gave it. */
  emoji?: string;
  line: string;
  /** A picture of the file that fills the card's top. Without one, its kind is shown there. */
  cover?: ReactNode;
  /** A small mark after its name, such as its tags. */
  end?: ReactNode;
  /** What else VoiceOver says, such as what those tags are. */
  hint?: string;
  /** Given while several are being picked: whether this one is. */
  selected?: boolean;
  /** It is open beside the list. */
  active?: boolean;
  className?: string;
  onPress: () => void;
  onLongPress?: () => void;
};

/** A file as a picture of its first page, or a folder, with its name under it. */
export function FileCard({ kind, kindName, name, emoji, line, cover, end, hint, selected, active, className, onPress, onLongPress }: FileCardProps) {
  return (
    <Press
      scrolls
      accessibilityRole={selected === undefined ? "button" : "checkbox"}
      active={active}
      accessibilityState={{ checked: selected, selected: active }}
      accessibilityLabel={[name, kindName, line, hint].filter(Boolean).join(", ")}
      wash="rounded-xl bg-row-active"
      className={cn("rounded-xl p-1.5", className)}
      onPress={onPress}
      onLongPress={onLongPress}
    >
      <View className="aspect-[4/3] items-center justify-center overflow-hidden rounded-lg border-[0.5px] border-charcoal-border-strong bg-row-hover">
        {cover ?? <FileKindMark kind={kind} emoji={emoji} />}
        {selected === undefined ? null : (
          <View className="absolute top-1.5 right-1.5 rounded-sm bg-charcoal-bg">
            <CheckMark checked={selected} />
          </View>
        )}
      </View>
      <View className="flex-row items-center gap-1.5 px-0.5 pt-1.5">
        <FileKindMark bare kind={kind} emoji={emoji} />
        <Text oneLine size="meta" weight="medium" className="min-w-0 flex-1">{name}</Text>
        {end}
      </View>
      <Text oneLine size="caption" tone="muted" className="px-0.5">{line}</Text>
    </Press>
  );
}
