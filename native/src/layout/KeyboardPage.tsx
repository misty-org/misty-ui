import type { ReactNode } from "react";
import { View } from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** A page whose foot, such as a message box, rides on the keyboard and otherwise clears the home bar. */
export function KeyboardPage({ foot, children }: { foot?: ReactNode; children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  const room = foot ? Math.max(bottom, 13.5) : 0;
  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={foot ? 9 - room : 0} style={{ flex: 1 }}>
      {children}
      {foot ? <View style={{ paddingBottom: room }}>{foot}</View> : null}
    </KeyboardAvoidingView>
  );
}
