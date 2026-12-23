import { useEffect } from "react";
import { AccessibilityInfo, View } from "react-native";
import { Button } from "../controls/Button";
import { Text } from "../display/Text";
import { cn } from "../lib/class_names";

/** Something to know about the page it sits on, with at most one thing to do about it. */
export function Notice({
  message,
  tone = "default",
  action,
  className,
}: {
  message: string;
  tone?: "default" | "error";
  action?: { label: string; onPress: () => void };
  className?: string;
}) {
  useEffect(() => {
    if (tone === "error") AccessibilityInfo.announceForAccessibility(message);
  }, [message, tone]);
  return (
    <View className={cn("gap-2.5 rounded-xl px-3.5 py-3", tone === "error" ? "bg-danger-wash" : "bg-row-hover", className)}>
      <Text size="meta" tone={tone === "error" ? "danger" : "default"}>{message}</Text>
      {action ? <Button label={action.label} onPress={action.onPress} className="self-start" /> : null}
    </View>
  );
}
