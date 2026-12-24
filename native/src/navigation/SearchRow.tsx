import type { ReactNode } from "react";
import { View } from "react-native";
import { Press } from "../controls/Press";
import { Text, type TextProps } from "../display/Text";
import { useLargeText } from "../lib/large_text";

/** Words of a result, with the ones that were searched for marked. */
export type FoundWords = readonly { text: string; marked: boolean }[];

function Marked({ words, ...text }: { words: FoundWords } & TextProps) {
  return (
    <Text {...text}>
      {words.map((part, index) =>
        part.marked ? <Text key={index} size={null} weight={null} tone="bright" className="bg-cream/14">{part.text}</Text> : part.text,
      )}
    </Text>
  );
}

const plain = (words: FoundWords) => words.map((part) => part.text).join("");

export type SearchRowProps = {
  /** A glyph or a face, at most 32pt wide. */
  mark: ReactNode;
  title: FoundWords;
  /** The words around what matched, when that isn't the title. */
  excerpt?: FoundWords;
  /** What it is or where it is. */
  detail?: string;
  when?: string;
  /** Something other than the time at the end, such as a spinner. */
  end?: ReactNode;
  onPress: () => void;
  /** Shows more about it. VoiceOver offers it as an action. */
  onLongPress?: () => void;
};

/** One thing a search found, whatever it is. */
export function SearchRow({ mark, title, excerpt, detail, when, end, onPress, onLongPress }: SearchRowProps) {
  const large = useLargeText();
  const at = when ? <Text size="caption" tone="muted">{when}</Text> : null;
  return (
    <Press
      scrolls
      accessibilityLabel={[plain(title), excerpt && plain(excerpt), detail, when].filter(Boolean).join(", ")}
      wash="rounded-lg bg-row-active"
      className="mx-2 min-h-12 flex-row items-center gap-3 rounded-lg px-2 py-1.5"
      accessibilityActions={onLongPress ? [{ name: "longpress", label: "More about it" }] : undefined}
      onAccessibilityAction={({ nativeEvent }) => nativeEvent.actionName === "longpress" && onLongPress?.()}
      onPress={onPress}
      onLongPress={onLongPress}
    >
      <View className="w-8 items-center">{mark}</View>
      <View className="min-w-0 flex-1">
        <View className="flex-row items-baseline gap-2">
          <Marked words={title} oneLine={!large} weight="medium" className="min-w-0 flex-1" />
          {large ? null : at}
        </View>
        {excerpt?.length ? <Marked words={excerpt} size="meta" tone="muted" numberOfLines={2} /> : null}
        {detail ? <Text oneLine={!large} size={excerpt?.length ? "caption" : "meta"} tone="muted">{detail}</Text> : null}
        {large ? at : null}
      </View>
      {end}
    </Press>
  );
}
