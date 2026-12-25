import type { ReactNode } from "react";
import { View } from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { cn } from "../lib/class_names";

/** A page whose foot, such as a message box, rides on the keyboard and otherwise clears the home bar. */
export function KeyboardPage({ foot, reading, children }: { foot?: ReactNode; /** The page is a column of reading, so its foot is as wide as that column. */ reading?: boolean; children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  const room = foot ? Math.max(bottom, 13.5) : 0;
  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={foot ? 9 - room : 0} style={{ flex: 1 }}>
      {children}
      {foot ? <View style={{ paddingBottom: room }} className={cn(reading && "w-full max-w-3xl self-center")}>{foot}</View> : null}
    </KeyboardAvoidingView>
  );
}
