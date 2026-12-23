import * as Haptics from "expo-haptics";
import { useEffect, useState } from "react";
import { AccessibilityInfo, TextInput, View } from "react-native";
import { Text } from "../display/Text";
import { cn } from "../lib/class_names";
import { hidden } from "../lib/hidden";

/**
 * A short code of digits, one box each. iOS fills it from a message or the password manager, and
 * `onFull` runs as the last digit lands.
 */
export function CodeField({
  label,
  value,
  onChangeText,
  onFull,
  length = 6,
  error,
  disabled,
  autoFocus,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  onFull?: (value: string) => void;
  length?: number;
  error?: string;
  /** Being checked: it keeps its keyboard, and takes nothing more. */
  disabled?: boolean;
  autoFocus?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!error) return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    AccessibilityInfo.announceForAccessibility(error);
  }, [error]);
  return (
    <View className="gap-2">
      <View className={cn("flex-row gap-2", disabled && "opacity-50")}>
        {Array.from({ length }, (_, index) => (
          <View
            key={index}
            pointerEvents="none"
            {...hidden()}
            className={cn(
              "h-13 flex-1 items-center justify-center rounded-lg border bg-row-active",
              error ? "border-danger" : focused && index === Math.min(value.length, length - 1) ? "border-cream-muted" : "border-transparent",
            )}
          >
            <Text allowFontScaling={false} size="title" tone="bright" weight="medium" className="tabular-nums">{value[index] ?? ""}</Text>
          </View>
        ))}
        <TextInput
          autoFocus={autoFocus}
          caretHidden
          value={value}
          onChangeText={(text) => {
            if (disabled) return;
            const digits = text.replace(/\D/g, "").slice(0, length);
            onChangeText(digits);
            if (digits.length === length && digits !== value) onFull?.(digits);
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          accessibilityLabel={label}
          accessibilityHint={error}
          className="absolute inset-0 text-transparent"
          style={{ fontSize: 1 }}
        />
      </View>
      {error ? <Text size="meta" tone="danger" className="px-1">{error}</Text> : null}
    </View>
  );
}
