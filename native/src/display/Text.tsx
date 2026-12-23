import { Text as NativeText, type TextProps as NativeTextProps } from "react-native";
import { cn } from "../lib/class_names";

export type TextSize =
  | "micro" | "caption" | "meta" | "control" | "body" | "page" | "title" | "display";
export type TextTone =
  | "default" | "bright" | "muted" | "danger" | "working" | "waiting" | "failed" | "done";
export type TextWeight = "normal" | "medium" | "semibold";

const sizes: Record<TextSize, string> = {
  micro: "text-micro",
  caption: "text-caption",
  meta: "text-meta",
  control: "text-control",
  body: "text-body",
  page: "text-page",
  title: "text-title",
  display: "text-display",
};
const tones: Record<TextTone, string> = {
  default: "text-cream",
  bright: "text-cream-bright",
  muted: "text-cream-muted",
  danger: "text-danger",
  working: "text-state-working",
  waiting: "text-state-waiting",
  failed: "text-state-failed",
  done: "text-state-done",
};
const weights: Record<TextWeight, string> = {
  normal: "font-normal",
  medium: "font-medium",
  semibold: "font-semibold",
};

export type TextProps = NativeTextProps & {
  /** `null` in any of these keeps what the text around it has. */
  size?: TextSize | null;
  tone?: TextTone | null;
  weight?: TextWeight | null;
  mono?: boolean;
  /** Keeps to one line. */
  oneLine?: boolean;
};

/** All text on the phone. It grows with the text size set in iOS. */
export function Text({
  size = "control",
  tone = "default",
  weight = "normal",
  mono,
  oneLine,
  className,
  ...props
}: TextProps) {
  return (
    <NativeText
      numberOfLines={oneLine ? 1 : undefined}
      {...props}
      className={cn(mono ? "font-mono" : "font-sans", size && sizes[size], tone && tones[tone], weight && weights[weight], className)}
    />
  );
}
