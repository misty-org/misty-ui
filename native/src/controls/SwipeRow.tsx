import * as Haptics from "expo-haptics";
import type { LucideIcon } from "lucide-react-native";
import { useRef, useState, type ReactNode } from "react";
import { View, type ViewProps } from "react-native";
import ReanimatedSwipeable, { type SwipeableMethods } from "react-native-gesture-handler/ReanimatedSwipeable";
import { Text } from "../display/Text";
import { Icon } from "../icons/Icon";
import { cn } from "../lib/class_names";
import { springs } from "../lib/motion";
import { Press } from "./Press";

export type SwipeAction = { label: string; icon: LucideIcon; danger?: boolean; onPress: () => void };

/** The row's actions as VoiceOver offers them. They go on the row's own control. */
export type RowActions = Pick<ViewProps, "accessibilityActions" | "onAccessibilityAction">;

export type SwipeRowProps = {
  actions: readonly SwipeAction[];
  children: (rowActions: RowActions) => ReactNode;
};

/** A row whose actions wait under it, uncovered by a swipe to the left. */
export function SwipeRow({ actions, children }: SwipeRowProps) {
  const row = useRef<SwipeableMethods>(null);
  const [open, setOpen] = useState(false);
  return (
    <ReanimatedSwipeable
      ref={row}
      friction={1}
      rightThreshold={36}
      overshootFriction={4}
      animationOptions={springs.snappy}
      onSwipeableWillOpen={() => {
        setOpen(true);
        void Haptics.selectionAsync();
      }}
      onSwipeableClose={() => setOpen(false)}
      renderRightActions={() => (
        <View className="flex-row" accessibilityElementsHidden={!open} importantForAccessibility={open ? "auto" : "no-hide-descendants"}>
          {actions.map((action) => (
            <Press
              key={action.label}
              accessibilityLabel={action.label}
              wash={action.danger ? "bg-danger-wash" : "bg-control-hover"}
              className={cn("w-16 items-center justify-center gap-0.5", action.danger ? "bg-danger-wash" : "bg-control-active")}
              onPress={() => {
                row.current?.close();
                action.onPress();
              }}
            >
              <Icon icon={action.icon} color={action.danger ? "danger" : "cream-bright"} />
              <Text size="caption" oneLine className={action.danger ? "text-danger" : "text-cream-bright"}>{action.label}</Text>
            </Press>
          ))}
        </View>
      )}
    >
      {children({
        accessibilityActions: actions.map(({ label }) => ({ name: label, label })),
        onAccessibilityAction: (event) =>
          actions.find((action) => action.label === event.nativeEvent.actionName)?.onPress(),
      })}
    </ReanimatedSwipeable>
  );
}
