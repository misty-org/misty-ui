import { Minus, Plus } from "lucide-react-native";
import { View } from "react-native";
import { Text } from "../display/Text";
import { IconButton } from "./IconButton";

/** A number that goes up and down, such as a text size. */
export function Stepper({ label, value, min = 1, max = 999, step = 1, onChange }: { label: string; value: number; min?: number; max?: number; step?: number; onChange: (value: number) => void }) {
  const to = (next: number) => onChange(Math.min(max, Math.max(min, next)));
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: String(value) }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={({ nativeEvent }) => to(value + (nativeEvent.actionName === "increment" ? step : -step))}
      className="min-h-11 flex-row items-center gap-1 px-4"
    >
      <Text className="min-w-0 flex-1">{label}</Text>
      <IconButton label="Less" icon={Minus} variant="secondary" disabled={value <= min} onPress={() => to(value - step)} />
      <Text weight="medium" tone="bright" className="min-w-12 text-center tabular-nums">{value}</Text>
      <IconButton label="More" icon={Plus} variant="secondary" disabled={value >= max} onPress={() => to(value + step)} />
    </View>
  );
}
