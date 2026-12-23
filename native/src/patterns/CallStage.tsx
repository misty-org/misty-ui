import { Children, type ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { cn } from "../lib/class_names";

/**
 * Where a call's people are seen. Up to two share it one over the other, more in pairs. With `focus`,
 * that tile fills the stage and the rest sit in a strip under it.
 */
export function CallStage({
  focus,
  pip,
  dimmed,
  children,
}: {
  focus?: ReactNode;
  /** The person's own tile in a call of two, small in the corner of the other's. */
  pip?: ReactNode;
  /** The connection is lost and on its way back. Say so in words beside it. */
  dimmed?: boolean;
  /** The `CallTile`s. */
  children: ReactNode;
}) {
  const tiles = Children.toArray(children);
  const across = tiles.length > 2 ? 2 : 1;
  const rows = Array.from({ length: Math.ceil(tiles.length / across) }, (_, row) => tiles.slice(row * across, (row + 1) * across));
  return (
    <View accessibilityState={{ busy: dimmed }} className={cn("min-h-0 flex-1 gap-2", dimmed && "opacity-45")}>
      {focus ? (
        <>
          <View className="min-h-0 flex-1">{focus}</View>
          {tiles.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerClassName="gap-2">
              {tiles.map((tile, index) => (
                <View key={index} className="h-26 w-36">{tile}</View>
              ))}
            </ScrollView>
          ) : null}
        </>
      ) : (
        rows.map((row, index) => (
          <View key={index} className="min-h-0 flex-1 flex-row gap-2">{row}</View>
        ))
      )}
      {pip ? <View className="absolute right-2 bottom-2 h-36 w-26 rounded-xl bg-charcoal-bg">{pip}</View> : null}
    </View>
  );
}
