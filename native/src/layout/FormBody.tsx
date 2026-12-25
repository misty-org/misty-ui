import { useState, type ReactNode } from "react";
import { View, type ViewStyle } from "react-native";
import { KeyboardAwareScrollView, KeyboardStickyView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { cn } from "../lib/class_names";
import { keyboardDismissMode } from "../lib/keyboard";
import { formWidth } from "./Pane";

/** What stays between the buttons and the keyboard. */
const gap = 9;

export type FormBodyProps = {
  /** The buttons, along the foot of the page and over the keyboard. */
  foot?: ReactNode;
  footClassName?: string;
  /** How much under the text being typed stays in view: the rest of its field, and its hint or rules. */
  clear?: number;
  contentStyle?: ViewStyle;
  children?: ReactNode;
};

/** A page's body with things to fill in. It scrolls so neither the keyboard nor the buttons cover the field being typed in. */
export function FormBody({ foot, footClassName, clear = 54, contentStyle, children }: FormBodyProps) {
  const room = Math.max(useSafeAreaInsets().bottom, 13.5);
  const [footHeight, setFootHeight] = useState(0);
  // Over the keyboard the foot drops the room it leaves for the home indicator.
  const spare = foot ? room - gap : 0;
  return (
    <View className="flex-1">
      <KeyboardAwareScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[{ width: "100%", maxWidth: formWidth, alignSelf: "center" }, contentStyle]}
        bottomOffset={(foot ? footHeight - spare : 0) + clear}
        extraKeyboardSpace={-spare}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={keyboardDismissMode}
        alwaysBounceVertical={false}
      >
        {children}
      </KeyboardAwareScrollView>
      {foot ? (
        <KeyboardStickyView offset={{ opened: spare }} onLayout={(event) => setFootHeight(event.nativeEvent.layout.height)}>
          <View className={cn("bg-charcoal-bg pt-2", footClassName)} style={{ paddingBottom: room }}>
            <View className="w-full max-w-[420px] gap-2 self-center">{foot}</View>
          </View>
        </KeyboardStickyView>
      ) : null}
    </View>
  );
}
