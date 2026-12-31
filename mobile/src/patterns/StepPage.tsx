import { ChevronLeft } from "lucide-react-native";
import type { ReactNode } from "react";
import { View } from "react-native";
import Animated, { FadeInDown, useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { IconButton } from "../controls/IconButton";
import { Text } from "../display/Text";
import { FormBody } from "../layout/FormBody";
import { cn } from "../lib/classNames";
import { hidden } from "../lib/hidden";

export type StepPageProps = {
  /** Goes to the page before; Back shows only when it is given. */
  onBack?: () => void;
  /** How many steps there are and which this is, from 0. With one, no progress shows. */
  steps?: number;
  current?: number;
  /** The step's glyph, bare over its heading: never on a tile, card or well. */
  icon?: ReactNode;
  title: string;
  /** The muted line that finishes the heading. */
  line?: string;
  children?: ReactNode;
  /** How much under the text being typed stays in view, when it is more than a hint. */
  clear?: number;
  /** The buttons that move on, along the foot and over the keyboard. */
  actions?: ReactNode;
  /** Small print after the content, such as the way to the other page. */
  foot?: ReactNode;
};

/** One step of getting in or getting set up: its heading (beside Back when it can go back), what it asks, and the buttons that move on. */
export function StepPage({ onBack, steps = 1, current = 0, icon, title, line, children, clear, actions, foot }: StepPageProps) {
  const { top } = useSafeAreaInsets();
  const still = useReducedMotion();
  // The bar holds one thing beside Back: the progress, or else the heading.
  const inBar = Boolean(onBack) && steps <= 1 && !icon;
  const heading = <Text size={inBar ? "title" : "display"} tone="bright" weight="semibold" accessibilityRole="header">{title}</Text>;
  return (
    <View className="flex-1 bg-charcoal-bg" style={{ paddingTop: top }}>
      <View className="min-h-12 flex-row items-center px-2">
        <View className="w-10">{onBack ? <IconButton label="Back" icon={ChevronLeft} onPress={onBack} /> : null}</View>
        {steps > 1 ? (
          <View
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={`Step ${current + 1} of ${steps}`}
            className="flex-1 flex-row justify-center gap-1.5"
          >
            {Array.from({ length: steps }, (_, index) => (
              <View key={index} className={cn("h-1 w-6 rounded-full", index <= current ? "bg-cream-bright" : "bg-control-active")} />
            ))}
          </View>
        ) : (
          <View className="min-w-0 flex-1 px-1">{inBar ? heading : null}</View>
        )}
        {inBar ? null : <View className="w-10" />}
      </View>
      <FormBody foot={actions} footClassName="px-4" clear={clear} contentStyle={{ paddingTop: 18, paddingBottom: 27, paddingHorizontal: 18 }}>
        <Animated.View key={title} entering={still ? undefined : FadeInDown.duration(260)} className="w-full max-w-[420px] gap-6 self-center">
          {inBar && !line ? null : (
            <View className="gap-1.5 px-1">
              {icon ? <View {...hidden()} className="mb-3 items-start">{icon}</View> : null}
              {inBar ? null : heading}
              {line ? <Text size="body" tone="muted">{line}</Text> : null}
            </View>
          )}
          {children}
          {foot ? <Text tone="muted" className="text-center">{foot}</Text> : null}
        </Animated.View>
      </FormBody>
    </View>
  );
}
