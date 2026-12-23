import * as Haptics from "expo-haptics";
import { View } from "react-native";
import { CheckMark } from "../controls/CheckMark";
import { MenuBullet } from "../controls/OptionRow";
import { Press } from "../controls/Press";
import { Text } from "../display/Text";
import { cn } from "../lib/class_names";

export type ChoiceListOption = { label: string; description?: string };

/** The answers a question offers, each with what it means. Several can be picked when `multiple`. */
export function ChoiceList({
  label,
  options,
  selected,
  multiple,
  disabled,
  onSelect,
}: {
  /** The question, for VoiceOver. */
  label: string;
  options: readonly ChoiceListOption[];
  selected: readonly string[];
  multiple?: boolean;
  disabled?: boolean;
  onSelect: (label: string) => void;
}) {
  return (
    <View accessibilityRole={multiple ? undefined : "radiogroup"} accessibilityLabel={label} className="gap-1">
      {options.map((option) => {
        const picked = selected.includes(option.label);
        return (
          <Press
            key={option.label}
            scrolls
            disabled={disabled}
            accessibilityRole={multiple ? "checkbox" : "radio"}
            accessibilityLabel={option.description ? `${option.label}, ${option.description}` : option.label}
            accessibilityState={{ checked: picked, disabled }}
            wash="rounded-lg bg-control-hover"
            className={cn("min-h-11 flex-row items-start gap-3 rounded-lg px-3 py-2.5", picked ? "bg-control-hover" : "bg-row-hover", disabled && "opacity-50")}
            onPress={() => {
              void Haptics.selectionAsync();
              onSelect(option.label);
            }}
          >
            <View className="min-h-[22px] justify-center">{multiple ? <CheckMark checked={picked} /> : <MenuBullet selected={picked} />}</View>
            <View className="min-w-0 flex-1">
              <Text tone={picked ? "bright" : "default"} weight="medium">{option.label}</Text>
              {option.description ? <Text size="meta" tone="muted">{option.description}</Text> : null}
            </View>
          </Press>
        );
      })}
    </View>
  );
}
