import * as Haptics from "expo-haptics";
import { Check, Slash, X } from "lucide-react-native";
import { View } from "react-native";
import { Text } from "../display/Text";
import { Icon } from "../icons/Icon";
import { cn } from "../lib/class_names";
import { useLargeText } from "../lib/large_text";
import { Press } from "./Press";

export type Permission = "deny" | "inherit" | "allow";
const choices = [
  { value: "deny", label: "Deny", icon: X, color: "danger" },
  { value: "inherit", label: "From roles", icon: Slash, color: "cream-bright" },
  { value: "allow", label: "Allow", icon: Check, color: "state-done" },
] as const;

/** One permission in a channel, for a role or a person: denied, allowed, or left to the roles. */
export function PermissionRow({ label, value, disabled, onChange }: { label: string; value: Permission; disabled?: boolean; onChange: (value: Permission) => void }) {
  const stacks = useLargeText();
  return (
    <View className={cn("min-h-11 gap-3 rounded-lg px-2.5 py-1", stacks ? "py-2" : "flex-row items-center", disabled && "opacity-50")}>
      <Text className={stacks ? undefined : "min-w-0 flex-1"}>{label}</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} className="flex-row gap-0.5">
        {choices.map((choice) => {
          const picked = choice.value === value;
          return (
            <Press
              key={choice.value}
              scrolls
              disabled={disabled}
              hitSlop={{ top: 6, bottom: 6, left: 1, right: 1 }}
              accessibilityRole="radio"
              accessibilityLabel={`${label}: ${choice.label}`}
              accessibilityState={{ checked: picked, disabled }}
              wash="rounded-md bg-row-active"
              className={cn("h-8 w-11 items-center justify-center rounded-md", picked && "bg-control-hover")}
              onPress={() => {
                if (picked) return;
                void Haptics.selectionAsync();
                onChange(choice.value);
              }}
            >
              <Icon icon={choice.icon} color={picked ? choice.color : "cream-muted"} />
            </Press>
          );
        })}
      </View>
    </View>
  );
}
