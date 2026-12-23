import type { ReactNode } from "react";
import { Linking, ScrollView, View } from "react-native";
import { Text } from "../display/Text";

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const jumbo = /^(?:\p{Extended_Pictographic}[\uFE0F\u200D\p{Extended_Pictographic}\p{Emoji_Modifier}]*\s*){1,3}$/u;

const emoji = /(\p{Extended_Pictographic}[\uFE0F\u200D\p{Extended_Pictographic}\p{Emoji_Modifier}]*)/u;

/** Apple's emoji are taller than the words, and iOS moves a whole message's lines to fit one. A size down, they fit. */
const withEmoji = (words: string): ReactNode[] =>
  words.split(emoji).map((piece, index) => (index % 2 ? <Text key={`emoji-${index}`} className="text-[14px] leading-[24px]">{piece}</Text> : piece));

/**
 * A message's words. It draws `code`, **bold**, links, fenced blocks and the `mentions` it is told of
 * ("Ana Ruiz" for "@Ana Ruiz"). One to three emoji on their own are drawn large.
 */
export function MessageText({
  text,
  mentions = [],
  edited,
  onMention,
}: {
  text: string;
  mentions?: readonly string[];
  edited?: boolean;
  onMention?: (name: string) => void;
}) {
  if (jumbo.test(text.trim())) return <Text className="text-[34px] leading-[44px]">{text.trim()}</Text>;
  const names = [...mentions].sort((a, b) => b.length - a.length).map(escaped).join("|");
  const pieces = new RegExp(`(\`[^\`\\n]+\`|\\*\\*[^*\\n]+\\*\\*|https?://[^\\s)]+${names ? `|@(?:${names})(?!\\w)` : ""})`, "g");
  const line = (words: string): ReactNode[] =>
    words.split(pieces).map((piece, index) => {
      if (index % 2 === 0) return withEmoji(piece);
      if (piece.startsWith("`"))
        return <Text key={index} mono size="meta" tone="bright" className="bg-control-hover">{piece.slice(1, -1)}</Text>;
      if (piece.startsWith("**"))
        return <Text key={index} size="body" weight="semibold">{piece.slice(2, -2)}</Text>;
      if (piece.startsWith("@"))
        return (
          <Text key={index} size="body" weight="medium" tone="bright" className="bg-control-hover" onPress={() => onMention?.(piece.slice(1))}>
            {piece}
          </Text>
        );
      return (
        <Text key={index} size="body" tone="bright" className="underline" accessibilityRole="link" onPress={() => void Linking.openURL(piece)}>
          {piece.replace(/^https?:\/\//, "")}
        </Text>
      );
    });
  const blocks = text.split(/```(?:\w*\n)?([\s\S]*?)```/);
  const last = blocks.length - 1;
  return (
    <View className="gap-1.5">
      {blocks.map((block, index) => {
        const words = block.trim();
        if (index % 2)
          return (
            <ScrollView key={index} horizontal showsHorizontalScrollIndicator={false} className="rounded-lg bg-control-hover">
              <Text mono size="caption" className="px-3 py-2">{words}</Text>
            </ScrollView>
          );
        if (!words && !(edited && index === last)) return null;
        return (
          <Text key={index} size="body">
            {line(words)}
            {edited && index === last ? <Text size="micro" tone="muted">{words ? " " : ""}(edited)</Text> : null}
          </Text>
        );
      })}
    </View>
  );
}
