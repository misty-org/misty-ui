import { useCallback, useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import { useReanimatedKeyboardAnimation } from "react-native-keyboard-controller";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { initialWindowMetrics, useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { Text } from "../display/Text";
import { keyboardDismissMode } from "../lib/keyboard";
import { rubberBand, springs } from "../lib/motion";
import { onceSheetsLeft, sheetLeaves } from "../lib/sheets_leaving";

export type BottomSheetProps = {
  open: boolean;
  onClose: () => void;
  title?: string;
  /** What it is for, when it has no title. */
  label?: string;
  /** Takes the whole height under the status bar. Otherwise it is as tall as what it holds. */
  full?: boolean;
  /** Stays under what scrolls, such as a sheet's buttons. */
  footer?: ReactNode;
  children: ReactNode;
};

/** Misty's sheet: the page's own color with a hairline edge, rising on a spring and dragged away. */
export function BottomSheet({ open, onClose, title, label, full, footer, children }: BottomSheetProps) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // A page under a call’s strip or above a bar of its own has no room to leave there, but a sheet still covers the whole screen.
  const top = Math.max(insets.top, initialWindowMetrics?.insets.top ?? 0);
  const bottom = Math.max(insets.bottom, initialWindowMetrics?.insets.bottom ?? 0);
  const keyboard = useReanimatedKeyboardAnimation();
  const [mounted, setMounted] = useState(false);
  const leaves = mounted && !open;
  // Before the effect below, so a sheet that opens as this one closes waits for it.
  useLayoutEffect(() => (leaves ? sheetLeaves() : undefined), [leaves]);
  useEffect(() => (open && !mounted ? onceSheetsLeft(() => setMounted(true)) : undefined), [mounted, open]);
  const offset = useSharedValue(height);
  const tall = useSharedValue(height);
  const tallest = height - top - 9;
  // A sheet that holds more than it shows scrolls under a finger, so only its top drags it.
  const [shown, setShown] = useState(0);
  const [held, setHeld] = useState(0);
  const scrolls = held > shown + 1;

  const unmount = useCallback(() => setMounted(false), []);
  useEffect(() => {
    if (!mounted) return;
    if (open) offset.set(withSpring(0, springs.sheet));
    else
      // The page under it can't be touched until this ends, so it is quick and goes no further than
      // the sheet's own height.
      offset.set(
        withTiming(tall.get(), { duration: 200, easing: Easing.out(Easing.cubic) }, (finished) => {
          if (finished) scheduleOnRN(unmount);
        }),
      );
  }, [mounted, offset, open, tall, unmount]);

  const drag = Gesture.Pan()
    .activeOffsetY([-12, 12])
    .hitSlop(scrolls ? { top: 0, height: 64 } : undefined)
    .onChange((event) => {
      offset.set(event.translationY > 0 ? event.translationY : rubberBand(event.translationY, height));
    })
    .onEnd((event) => {
      if (event.translationY > 120 || event.velocityY > 700) scheduleOnRN(onClose);
      else offset.set(withSpring(0, { ...springs.snappy, velocity: event.velocityY }));
    });
  const sheet = useAnimatedStyle(() => ({ transform: [{ translateY: offset.get() }] }));
  const lift = useAnimatedStyle(() => ({ paddingBottom: Math.max(bottom, -keyboard.height.get()) + 9 }));
  const scrim = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, Math.max(0, offset.get() / tall.get())) }));

  if (!mounted) return null;
  return (
    <Modal transparent visible animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <GestureHandlerRootView style={{ flex: 1, justifyContent: "flex-end" }}>
        <Animated.View style={scrim} className="absolute inset-0 bg-scrim">
          <Pressable accessibilityLabel="Close" accessibilityRole="button" onPress={onClose} style={{ flex: 1 }} />
        </Animated.View>
        <GestureDetector gesture={drag}>
          <Animated.View
            accessibilityViewIsModal
            accessibilityLabel={label ?? title}
            onAccessibilityEscape={onClose}
            onLayout={(event) => tall.set(event.nativeEvent.layout.height)}
            // A part of a pixel under it would show the page.
            style={[{ maxHeight: tallest, height: full ? tallest : undefined, marginBottom: -StyleSheet.hairlineWidth }, sheet]}
            className="w-full max-w-[560px] self-center overflow-hidden rounded-t-[24px] border-[0.5px] border-b-0 border-charcoal-border-strong bg-charcoal-card"
          >
            <View className="h-5 items-center justify-center">
              <View className="h-1 w-9 rounded-full bg-control-active" />
            </View>
            {title ? (
              <View className="min-h-10 justify-center px-4 pb-1">
                <Text size="title" tone="bright" weight="semibold" accessibilityRole="header">{title}</Text>
              </View>
            ) : null}
            <ScrollView
              style={{ flexGrow: full ? 1 : 0, flexShrink: 1 }}
              scrollEnabled={scrolls}
              onLayout={(event) => setShown(event.nativeEvent.layout.height)}
              onContentSizeChange={(_, size) => setHeld(size)}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={keyboardDismissMode}
            >
              {children}
            </ScrollView>
            <Animated.View style={lift}>
              <View className="w-full max-w-[444px] self-center">{footer}</View>
            </Animated.View>
          </Animated.View>
        </GestureDetector>
      </GestureHandlerRootView>
    </Modal>
  );
}
