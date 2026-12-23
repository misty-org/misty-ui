import type { LucideIcon } from "lucide-react-native";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Press } from "../controls/Press";
import { Text } from "../display/Text";
import { Icon } from "../icons/Icon";
import { cn } from "../lib/class_names";
import { useLargeText } from "../lib/large_text";

export type BarAction = { label: string; icon: LucideIcon; danger?: boolean; disabled?: boolean; onPress: () => void };

/** What can be done with the things picked in a list, along the foot of the page. In large text only the glyphs are left. */
export function ActionBar({ label, actions }: { /** What it acts on, for VoiceOver. */ label: string; actions: readonly BarAction[] }) {
  const { bottom } = useSafeAreaInsets();
  const large = useLargeText();
  return (
    <View accessibilityRole="toolbar" accessibilityLabel={label} style={{ paddingBottom: Math.max(bottom, 9) }} className="border-t-[0.5px] border-charcoal-border bg-charcoal-bg">
      <View className="flex-row gap-1 px-2 pt-1">
        {actions.map((action) => (
          <Press
            key={action.label}
            disabled={action.disabled}
            accessibilityLabel={action.label}
            accessibilityState={{ disabled: action.disabled }}
            wash={cn("rounded-lg", action.danger ? "bg-danger-wash" : "bg-control-active")}
            className={cn("min-h-12 flex-1 items-center justify-center gap-0.5 rounded-lg px-1 py-1", action.disabled && "opacity-50")}
            onPress={action.onPress}
          >
            <Icon icon={action.icon} color={action.danger ? "danger" : "cream-bright"} />
            {large ? null : <Text oneLine size="caption" tone={action.danger ? "danger" : "default"}>{action.label}</Text>}
          </Press>
        ))}
      </View>
    </View>
  );
}
