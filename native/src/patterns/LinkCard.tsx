import { Image, View } from "react-native";
import { Press } from "../controls/Press";
import { Text } from "../display/Text";

/** What the page behind a link says about itself. */
export function LinkCard({ site, title, line, picture, onPress, onLongPress }: { site?: string; title: string; line?: string; picture?: string; onPress: () => void; onLongPress?: () => void }) {
  return (
    <Press
      accessibilityRole="link"
      accessibilityLabel={[site, title, line].filter(Boolean).join(", ")}
      wash="rounded-xl bg-charcoal-hover"
      className="max-w-[420px] flex-row overflow-hidden rounded-xl border-[0.5px] border-charcoal-border-strong bg-charcoal-card"
      onPress={onPress}
      onLongPress={onLongPress}
    >
      {picture ? <Image source={{ uri: picture }} resizeMode="cover" className="w-24 self-stretch" /> : null}
      <View className="min-w-0 flex-1 justify-center gap-0.5 px-3 py-2">
        {site ? <Text oneLine size="meta" tone="muted">{site}</Text> : null}
        <Text size="body" weight="medium" tone="bright" numberOfLines={2}>{title}</Text>
        {line ? <Text size="meta" tone="muted" numberOfLines={2}>{line}</Text> : null}
      </View>
    </Press>
  );
}
