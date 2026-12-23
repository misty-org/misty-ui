import type { Ref } from "react";
import { TextInput, type TextInputInstance, type TextInputProps } from "react-native";
import { cn } from "../lib/class_names";
import { useThemeColor } from "../lib/theme";

/** One line to type in, framed like the search field. */
export function TextField({ label, className, ...props }: TextInputProps & { label: string; ref?: Ref<TextInputInstance> }) {
  const muted = useThemeColor("cream-muted");
  const bright = useThemeColor("cream-bright");
  return (
    <TextInput
      placeholder={label}
      placeholderTextColor={muted}
      selectionColor={bright}
      accessibilityLabel={label}
      {...props}
      className={cn("min-h-10 rounded-lg bg-row-active px-3 font-sans text-[16px] text-cream", props.multiline ? "py-[12px]" : "py-2", className)}
    />
  );
}
