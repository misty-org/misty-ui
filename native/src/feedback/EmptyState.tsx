import type { ReactNode } from "react";
import { View } from "react-native";
import { Button } from "../controls/Button";
import { Text } from "../display/Text";

/** Says a page has nothing in it yet, with at most one button to change that. */
export function EmptyState({
  title,
  mark,
  action,
}: {
  title: string;
  mark?: ReactNode;
  action?: { label: string; onPress: () => void };
}) {
  return (
    <View className="flex-1 items-center justify-center p-6">
      {mark ? <View className="mb-3">{mark}</View> : null}
      <Text size="page" tone="bright" weight="semibold" accessibilityRole="header" className="text-center">
        {title}
      </Text>
      {action ? (
        <Button size="lg" variant="primary" label={action.label} onPress={action.onPress} className="mt-5" />
      ) : null}
    </View>
  );
}
