import type { LucideIcon } from "lucide-react-native";
import { memo, useEffect, useMemo, useState } from "react";
import { ScrollView, View } from "react-native";
import { Press } from "../controls/Press";
import { SearchField } from "../controls/SearchField";
import { Text } from "../display/Text";
import { Icon } from "../icons/Icon";
import { cn } from "../lib/class_names";

export type PanelEmoji = { emoji: string; name: string };
export type EmojiSection = { id: string; title: string; icon: LucideIcon; emojis: readonly PanelEmoji[] };

/** A category can hold hundreds, so they are drawn a page at a time. */
const page = 96;

/** Every emoji by category, with a search over all of them. */
export function EmojiPanel({
  sections,
  search,
  skinTones,
  onPick,
}: {
  sections: readonly EmojiSection[];
  search: (query: string) => readonly PanelEmoji[];
  skinTones?: { options: readonly { label: string; sample: string }[]; value: number; onChange: (value: number) => void };
  onPick: (emoji: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string>();
  const section = sections.find((item) => item.id === picked) ?? sections[0];
  const asked = query.trim();
  const found = useMemo(() => (asked ? search(asked) : undefined), [asked, search]);
  const shown = found ?? section?.emojis ?? [];
  return (
    <View className="gap-2">
      <SearchField label="Search emoji" value={query} onChangeText={setQuery} className="mx-3" />
      {found ? null : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" contentContainerClassName="gap-0.5 px-2">
          {sections.map(({ id, title, icon }) => (
            <Press
              key={id}
              accessibilityRole="tab"
              accessibilityLabel={title}
              accessibilityState={{ selected: id === section?.id }}
              wash="rounded-lg bg-control-active"
              className={cn("size-10 items-center justify-center rounded-lg", id === section?.id && "bg-control-hover")}
              onPress={() => setPicked(id)}
            >
              <Icon icon={icon} color={id === section?.id ? "cream-bright" : "cream-muted"} />
            </Press>
          ))}
        </ScrollView>
      )}
      <Text size="meta" tone="muted" className="px-4">{found ? (found.length ? "Results" : `No emoji matches “${asked}”`) : section?.title}</Text>
      <Grid key={found ? `found-${asked}` : section?.id} emojis={shown} onPick={onPick} />
      {skinTones ? (
        <View accessibilityRole="radiogroup" accessibilityLabel="Skin tone" className="flex-row gap-1 px-2 pt-1">
          {skinTones.options.map(({ label, sample }, at) => (
            <Press
              key={label}
              accessibilityRole="radio"
              accessibilityLabel={label}
              accessibilityState={{ checked: skinTones.value === at }}
              wash="rounded-lg bg-control-active"
              className={cn("h-10 flex-1 items-center justify-center rounded-lg", skinTones.value === at && "bg-control-hover")}
              onPress={() => skinTones.onChange(at)}
            >
              <Text allowFontScaling={false} className="text-[20px] leading-[28px]">{sample}</Text>
            </Press>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const Grid = memo(function Grid({ emojis, onPick }: { emojis: readonly PanelEmoji[]; onPick: (emoji: string) => void }) {
  const [count, setCount] = useState(page);
  const more = count < emojis.length;
  useEffect(() => {
    if (!more) return;
    const timer = setTimeout(() => setCount((now) => now + page), 40);
    return () => clearTimeout(timer);
  }, [count, more]);
  return (
    <View className="flex-row flex-wrap px-2">
      {emojis.slice(0, count).map(({ emoji, name }) => (
        <Press key={emoji} accessibilityLabel={name} wash="rounded-lg bg-control-active" className="h-11 w-[12.5%] items-center justify-center rounded-lg" onPress={() => onPick(emoji)}>
          <Text allowFontScaling={false} className="text-[24px] leading-[32px]">{emoji}</Text>
        </Press>
      ))}
    </View>
  );
});
