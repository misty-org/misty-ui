import { View } from "react-native";
import { Text } from "./Text";

/** How many messages wait at a row's end: a small bare number that never shouts. Nothing at zero. */
export function CountMark({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <View accessible accessibilityLabel={`${count} unread`} className="h-4 min-w-4 items-center justify-center">
      <Text allowFontScaling={false} className="text-[10px] leading-[16px] tabular-nums">
        {count > 99 ? "99+" : count}
      </Text>
    </View>
  );
}
