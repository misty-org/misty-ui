import * as Haptics from "expo-haptics";
import { View } from "react-native";
import { Press } from "../controls/Press";
import { Text } from "../display/Text";
import { cn } from "../lib/class_names";

const two = (value: number) => String(value).padStart(2, "0");
const rowsOf = (values: number[], size: number) =>
  Array.from({ length: Math.ceil(values.length / size) }, (_, row) => values.slice(row * size, (row + 1) * size));
const hours = rowsOf(Array.from({ length: 24 }, (_, hour) => hour), 6);
const minutes = rowsOf(Array.from({ length: 12 }, (_, at) => at * 5), 6);

function Choices({ title, rows, picked, spoken, onPick }: { title: string; rows: number[][]; picked: number; spoken: (value: number) => string; onPick: (value: number) => void }) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={title}>
      <Text size="caption" tone="muted" className="pb-1 pl-2">{title}</Text>
      {rows.map((row) => (
        <View key={row[0]} className="flex-row">
          {row.map((value) => {
            const selected = value === picked;
            return (
              <Press
                key={value}
                accessibilityRole="radio"
                accessibilityLabel={spoken(value)}
                accessibilityState={{ selected }}
                wash="rounded-lg bg-control-active"
                className={cn("min-h-10 flex-1 items-center justify-center rounded-lg", selected && "bg-cream-bright")}
                onPress={() => {
                  void Haptics.selectionAsync();
                  onPick(value);
                }}
              >
                <Text weight={selected ? "semibold" : "normal"} className={cn("tabular-nums", selected && "text-charcoal-bg")}>{two(value)}</Text>
              </Press>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** A time of day to pick, as its hour and its minute: "09:30". */
export function TimeGrid({ value, onPick }: { value: string; onPick: (time: string) => void }) {
  const [hour = 0, minute = 0] = value.split(":").map(Number);
  return (
    <View className="gap-3 px-3">
      <Choices title="Hour" rows={hours} picked={hour} spoken={(next) => `${two(next)}:${two(minute)}`} onPick={(next) => onPick(`${two(next)}:${two(minute)}`)} />
      <Choices title="Minute" rows={minutes} picked={minute} spoken={(next) => `${two(hour)}:${two(next)}`} onPick={(next) => onPick(`${two(hour)}:${two(next)}`)} />
    </View>
  );
}
