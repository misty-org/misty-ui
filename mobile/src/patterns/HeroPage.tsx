import { ChevronLeft } from "lucide-react-native";
import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ButtonStack } from "../controls/ButtonStack";
import { IconButton } from "../controls/IconButton";
import { Text } from "../display/Text";
import { hidden } from "../lib/hidden";

export type HeroPageProps = {
  /** Goes back to the page that asked; Back shows only when it is given. */
  onBack?: () => void;
  /** The product's mark, over the heading. */
  mark?: ReactNode;
  title: string;
  /** The muted line under the heading. */
  tagline?: string;
  /** What stands between the heading and the buttons, such as accounts to go on with. */
  children?: ReactNode;
  /** The page's buttons: the primary one first. */
  actions: ReactNode;
  /** The small print under the buttons, such as the terms. */
  legal?: ReactNode;
};

/** A page that greets, such as the first one: the mark and a large heading in the middle, then the buttons and a line of small print at the foot. The desktop's has the same order. */
export function HeroPage({ onBack, mark, title, tagline, children, actions, legal }: HeroPageProps) {
  const { top, bottom } = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-charcoal-bg" style={{ paddingTop: top }}>
      {onBack ? <View className="h-12 flex-row items-center px-2"><IconButton label="Back" icon={ChevronLeft} onPress={onBack} /></View> : null}
      <ScrollView alwaysBounceVertical={false} contentContainerStyle={{ flexGrow: 1, paddingBottom: Math.max(bottom, 18) }} contentContainerClassName="px-5">
        <View className="flex-1 items-center justify-center py-8">
          {mark ? <View {...hidden()} className="mb-5">{mark}</View> : null}
          <Text accessibilityRole="header" tone="bright" weight="semibold" className="text-center text-[34px] leading-[40px] tracking-tight">{title}</Text>
          {tagline ? <Text size="page" tone="muted" className="mt-1.5 text-center">{tagline}</Text> : null}
        </View>
        {children}
        <ButtonStack>{actions}</ButtonStack>
        {legal ? <Text size="caption" tone="muted" className="px-4 pt-4 text-center">{legal}</Text> : null}
      </ScrollView>
    </View>
  );
}
