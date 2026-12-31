import * as Haptics from "expo-haptics";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { View } from "react-native";
import { addDays, addMonths, dayDate, dayString, weekStartOf, type DayString, type WeekStart } from "@misty-ui/shared/patterns/dayStrings";
import { IconButton } from "../controls/IconButton";
import { Press } from "../controls/Press";
import { Text } from "../display/Text";
import { cn } from "../lib/classNames";
import { hidden } from "../lib/hidden";

export * from "@misty-ui/shared/patterns/dayStrings";

/** A month of days to pick one from. Today is bright, and the picked day is filled. */
export function MonthGrid({
  month,
  onMonthChange,
  value,
  min,
  max,
  weekStart = 1,
  onPick,
}: {
  /** The month shown, as any day in it. */
  month: DayString;
  onMonthChange: (month: DayString) => void;
  value?: DayString;
  min?: DayString;
  max?: DayString;
  weekStart?: WeekStart;
  onPick: (day: DayString) => void;
}) {
  const shown = dayDate(month);
  const first = new Date(shown.getFullYear(), shown.getMonth(), 1);
  const start = weekStartOf(first, weekStart);
  const today = dayString(new Date());
  const week = [0, 1, 2, 3, 4, 5, 6];
  return (
    <View className="px-3">
      <View className="flex-row items-center gap-1 pb-1 pl-2">
        <Text tone="bright" weight="medium" accessibilityLiveRegion="polite" className="flex-1">
          {shown.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
        </Text>
        <IconButton label="Previous month" icon={ChevronLeft} onPress={() => onMonthChange(dayString(addMonths(first, -1)))} />
        <IconButton label="Next month" icon={ChevronRight} onPress={() => onMonthChange(dayString(addMonths(first, 1)))} />
      </View>
      <View {...hidden()} className="flex-row">
        {week.map((at) => (
          <Text key={at} size="caption" tone="muted" className="flex-1 text-center">
            {addDays(start, at).toLocaleDateString(undefined, { weekday: "narrow" })}
          </Text>
        ))}
      </View>
      {[0, 1, 2, 3, 4, 5].map((row) => (
        <View key={row} className="flex-row">
          {week.map((at) => {
            const date = addDays(start, row * 7 + at);
            const day = dayString(date);
            const picked = day === value;
            const disabled = Boolean((min && day < min) || (max && day > max));
            return (
              <Press
                key={day}
                disabled={disabled}
                accessibilityLabel={date.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
                accessibilityState={{ selected: picked, disabled }}
                wash="rounded-lg bg-control-active"
                className={cn("min-h-10 flex-1 items-center justify-center rounded-lg", picked && "bg-cream-bright", disabled && "opacity-40")}
                onPress={() => {
                  void Haptics.selectionAsync();
                  onPick(day);
                }}
              >
                <Text
                  weight={day === today || picked ? "semibold" : "normal"}
                  tone={day === today ? "bright" : date.getMonth() === shown.getMonth() ? "default" : "muted"}
                  className={cn("tabular-nums", picked && "text-charcoal-bg")}
                >
                  {date.getDate()}
                </Text>
              </Press>
            );
          })}
        </View>
      ))}
    </View>
  );
}
