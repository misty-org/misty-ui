import type { ReactNode } from "react";
import { View } from "react-native";
import { Button } from "../controls/Button";
import { Text } from "../display/Text";

/** Says a page has nothing in it yet, with at most one button to change that. */
export function EmptyState({
  title,
  line,
  mark,
  action,
}: {
  title: string;
  /** What to know or do about it, when the title isn't enough. */
  line?: string;
  mark?: ReactNode;
  action?: { label: string; onPress: () => void };
}) {
  return (
    <View className="flex-1 items-center justify-center p-6">
      {mark ? <View className="mb-3">{mark}</View> : null}
      <Text size="page" tone="bright" weight="semibold" accessibilityRole="header" className="text-center">
        {title}
      </Text>
      {line ? <Text tone="muted" className="mt-1 text-center">{line}</Text> : null}
      {action ? (
        <Button size="lg" variant="primary" label={action.label} onPress={action.onPress} className="mt-5" />
      ) : null}
    </View>
  );
}
