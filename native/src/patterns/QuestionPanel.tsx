import type { ReactNode } from "react";
import { AccessibilityInfo, View } from "react-native";
import { useEffect } from "react";
import { Text } from "../display/Text";

/** A question that waits on the person, such as an approval, with its answers along the foot. */
export function QuestionPanel({
  title,
  aside,
  line,
  error,
  children,
  actions,
}: {
  title: string;
  /** A quiet word at the title's end, such as which question of how many this is. */
  aside?: string;
  line?: string;
  /** Why the answer didn't go through. */
  error?: string;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  useEffect(() => {
    if (error) AccessibilityInfo.announceForAccessibility(error);
  }, [error]);
  return (
    <View className="mx-3 gap-3 rounded-xl border-[0.5px] border-charcoal-border-strong bg-composer p-3">
      <View className="px-0.5">
        <View className="flex-row items-start gap-3">
          <Text tone="bright" weight="medium" accessibilityRole="header" className="min-w-0 flex-1">{title}</Text>
          {aside ? <Text size="meta" tone="muted" className="tabular-nums">{aside}</Text> : null}
        </View>
        {line ? <Text size="meta" tone="muted">{line}</Text> : null}
      </View>
      {children}
      {error ? <Text size="meta" tone="danger" className="px-0.5">{error}</Text> : null}
      {actions ? <View className="flex-row flex-wrap items-center justify-end gap-2">{actions}</View> : null}
    </View>
  );
}
