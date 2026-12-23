import { useState } from "react";
import { View } from "react-native";
import { Press } from "../controls/Press";
import { Text } from "../display/Text";

export type SelectionAction = { label: string; danger?: boolean; onPress: () => void };

/** What can be done with what is selected, in a small bar over it, or under it when there is no room. */
export function SelectionMenu({
  at,
  across,
  actions,
}: {
  /** The middle of the selection, and its top and bottom, in the view this is in. */
  at: { x: number; top: number; bottom: number };
  /** How wide that view is. */
  across: number;
  actions: readonly SelectionAction[];
}) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const left = Math.max(9, Math.min(at.x - size.width / 2, across - size.width - 9));
  const over = at.top - size.height - 9;
  return (
    <View
      onLayout={({ nativeEvent: { layout } }) => setSize({ width: layout.width, height: layout.height })}
      style={{ left, top: over < 4 ? at.bottom + 27 : over, opacity: size.width ? 1 : 0 }}
      className="absolute flex-row overflow-hidden rounded-xl border-[0.5px] border-charcoal-border-strong bg-charcoal-card px-1"
    >
      {actions.map(({ label, danger, onPress }) => (
        <Press key={label} accessibilityLabel={label} wash="rounded-lg bg-control-active" className="min-h-10 justify-center px-3" onPress={onPress}>
          <Text size="meta" weight="medium" className={danger ? "text-danger" : undefined}>{label}</Text>
        </Press>
      ))}
    </View>
  );
}
