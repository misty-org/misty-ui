import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { Press } from "../controls/Press";
import { Text } from "../display/Text";
import { Spinner } from "../feedback/Spinner";

export type Suggestion = { id: string; mark: ReactNode; label: string; line?: string };

/** What could finish the word being typed, such as who to mention, on a card over the message box. */
export function SuggestionRows({
  items,
  loading,
  note,
  onPick,
}: {
  items: readonly Suggestion[];
  /** Nothing to show yet, and in words what is being looked for. */
  loading?: string;
  /** Why there is nothing to pick. */
  note?: string;
  onPick: (id: string) => void;
}) {
  if (!items.length && !note && !loading) return null;
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      style={{ flexGrow: 0 }}
      className="mx-3 mb-1.5 max-h-56 rounded-xl border-[0.5px] border-charcoal-border-strong bg-composer"
      contentContainerClassName="p-1"
    >
      {!items.length ? (
        <View className="min-h-10 flex-row items-center gap-3 px-2 py-1">
          {loading ? <Spinner label={loading} /> : null}
          <Text size="meta" tone="muted" className="min-w-0 flex-1" accessibilityLiveRegion="polite">{loading ?? note}</Text>
        </View>
      ) : null}
      {items.map((item) => (
        <Press
          key={item.id}
          scrolls
          accessibilityLabel={item.line ? `${item.label}, ${item.line}` : item.label}
          wash="rounded-lg bg-charcoal-hover"
          className="min-h-10 flex-row items-center gap-3 rounded-lg px-2 py-1"
          onPress={() => onPick(item.id)}
        >
          {item.mark}
          <Text oneLine tone="bright" className={item.line ? "max-w-[60%] shrink-0" : "min-w-0 flex-1"}>{item.label}</Text>
          {item.line ? <Text oneLine size="meta" tone="muted" className="min-w-0 flex-1">{item.line}</Text> : null}
        </Press>
      ))}
    </ScrollView>
  );
}
