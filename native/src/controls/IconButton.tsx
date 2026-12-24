import type { LucideIcon } from "lucide-react-native";
import { View } from "react-native";
import { Icon } from "../icons/Icon";
import { cn } from "../lib/class_names";
import type { ThemeColor } from "../lib/theme";
import { Press, type PressProps } from "./Press";

export type IconButtonProps = Omit<PressProps, "children" | "wash"> & {
  /** What it does, for VoiceOver. */
  label: string;
  icon: LucideIcon;
  variant?: "quiet" | "secondary" | "primary";
  /** Something it opens is in use, such as a filter. */
  active?: boolean;
  /** Something new waits behind it. The label says so too. */
  dot?: boolean;
};

const colors: Record<"quiet" | "secondary" | "primary", ThemeColor> = {
  quiet: "cream-muted",
  secondary: "cream-bright",
  primary: "charcoal-bg",
};

/** The one icon-only button. It draws at 36pt and answers a finger over 45. */
export function IconButton({ label, icon, variant = "quiet", active, dot, disabled, className, ...props }: IconButtonProps) {
  return (
    <Press
      hitSlop={5}
      {...props}
      disabled={disabled}
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled), selected: active }}
      wash={cn("rounded-lg", variant === "primary" ? "bg-cream-action-hover" : "bg-control-active")}
      className={cn(
        "min-h-8 min-w-8 items-center justify-center rounded-lg",
        variant === "primary" && "bg-cream-bright",
        (variant === "secondary" || active) && "bg-control-hover",
        disabled && "opacity-50",
        className,
      )}
    >
      <View>
        <Icon icon={icon} color={active ? "cream-bright" : colors[variant]} />
        {dot ? <View className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-state-waiting" /> : null}
      </View>
    </Press>
  );
}
