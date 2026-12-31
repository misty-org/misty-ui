import type { LucideIcon } from "lucide-react-native";
import { isValidElement, type ReactElement } from "react";
import { Text } from "../display/Text";
import { Spinner } from "../feedback/Spinner";
import { Icon } from "../icons/Icon";
import { cn } from "../lib/classNames";
import { useLargeText } from "../lib/largeText";
import type { ThemeColor } from "../lib/theme";
import { Press, type PressProps } from "./Press";

export type ButtonVariant = "primary" | "secondary" | "quiet" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const looks: Record<ButtonVariant, { rest: string; wash: string; text: string; icon: ThemeColor }> = {
  primary: { rest: "bg-cream-bright", wash: "bg-cream-action-hover", text: "text-charcoal-bg", icon: "charcoal-bg" },
  secondary: { rest: "bg-control-hover", wash: "bg-control-hover", text: "text-cream-bright", icon: "cream-bright" },
  quiet: { rest: "", wash: "bg-control-active", text: "text-cream-muted", icon: "cream-muted" },
  danger: { rest: "bg-danger-wash", wash: "bg-danger-wash", text: "text-danger", icon: "danger" },
};
const sizes: Record<ButtonSize, { frame: string; corner: string; slop: number }> = {
  sm: { frame: "min-h-6 px-2 rounded-md", corner: "rounded-md", slop: 9 },
  md: { frame: "min-h-8 px-2.5 rounded-lg", corner: "rounded-lg", slop: 5 },
  lg: { frame: "min-h-10 px-3.5 rounded-lg", corner: "rounded-lg", slop: 0 },
};
/** The widest any button gets. It is wider than any phone, so only an iPad's page meets it. */
const widest = "max-w-[420px]";

export type ButtonProps = Omit<PressProps, "children" | "wash"> & {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** A glyph in the label's color, or a drawn mark in its own, such as `<Mark of="google-logo" />`. */
  icon?: LucideIcon | ReactElement;
  /** What it started is still going: it spins and can't be pressed again. */
  busy?: boolean;
};

/** Misty's button: flat, with its label in the control type. Nothing on it is glass. */
export function Button({ label, variant = "secondary", size = "md", icon, busy, disabled, className, ...props }: ButtonProps) {
  const look = looks[variant];
  const { frame, corner, slop } = sizes[size];
  const large = useLargeText();
  return (
    <Press
      hitSlop={slop}
      {...props}
      disabled={disabled || busy}
      accessibilityLabel={props.accessibilityLabel ?? label}
      accessibilityState={{ disabled: Boolean(disabled || busy), busy }}
      wash={cn(look.wash, corner)}
      className={cn("flex-row items-center justify-center gap-1.5 py-1", widest, frame, look.rest, disabled && "opacity-50", className)}
    >
      {busy ? <Spinner color={look.icon} /> : isValidElement(icon) ? icon : icon ? <Icon icon={icon as LucideIcon} color={look.icon} /> : null}
      <Text weight="medium" oneLine={!large} className={cn(look.text, large && "shrink text-center")}>{label}</Text>
    </Press>
  );
}
