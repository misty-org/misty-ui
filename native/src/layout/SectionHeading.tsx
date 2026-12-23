import type { ReactNode } from "react";
import { View } from "react-native";
import { Text } from "../display/Text";

/** The plain muted line over a group of rows. */
export function SectionHeading({ title, count, end }: { title: string; count?: number; /** Its own control, such as one that adds to it. */ end?: ReactNode }) {
  return (
    <View className="min-h-8 flex-row items-center gap-1 px-4 pt-2">
      <Text size="meta" tone="muted" weight="medium" accessibilityRole="header">{title}</Text>
      {count === undefined ? null : <Text size="meta" tone="muted" className="tabular-nums">{count}</Text>}
      {end ? <View className="-my-1 ml-auto -mr-1.5">{end}</View> : null}
    </View>
  );
}
