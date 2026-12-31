import type { ReactNode } from "react";
import { View } from "react-native";
import { cn } from "../lib/classNames";

/** The buttons that act for a whole page or form, one under the other and sharing one width: the primary one first. */
export function ButtonStack({ className, children }: { className?: string; children: ReactNode }) {
  return <View className={cn("w-full max-w-[420px] gap-2 self-center", className)}>{children}</View>;
}
