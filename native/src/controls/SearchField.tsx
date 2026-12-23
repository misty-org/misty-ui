import { Search, X } from "lucide-react-native";
import { useState } from "react";
import { TextInput, View, type TextInputProps } from "react-native";
import { Icon } from "../icons/Icon";
import { cn } from "../lib/class_names";
import { useThemeColor } from "../lib/theme";
import { Press } from "./Press";

export function SearchField({
  value,
  onChangeText,
  label,
  className,
  ...props
}: Omit<TextInputProps, "value" | "onChangeText"> & {
  value: string;
  onChangeText: (value: string) => void;
  label: string;
}) {
  const [focused, setFocused] = useState(false);
  const muted = useThemeColor("cream-muted");
  const bright = useThemeColor("cream-bright");
  return (
    <View
      className={cn(
        "min-h-10 flex-row items-center gap-2 rounded-lg border-[0.5px] border-transparent bg-row-hover px-2.5",
        focused && "border-control-active bg-row-active",
        className,
      )}
    >
      <Icon icon={Search} color="cream-muted" />
      <TextInput
        placeholder={label}
        placeholderTextColor={muted}
        selectionColor={bright}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        {...props}
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="min-w-0 flex-1 py-2 font-sans text-[16px] text-cream"
      />
      {value ? (
        <Press accessibilityLabel="Clear" hitSlop={9} wash="rounded-md bg-control-active" className="p-1" onPress={() => onChangeText("")}>
          <Icon icon={X} size="detail" color="cream-muted" />
        </Press>
      ) : null}
    </View>
  );
}
