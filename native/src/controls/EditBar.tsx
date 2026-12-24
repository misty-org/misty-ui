import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";

/** The tools for what is being edited, in one line that scrolls sideways. It sits in a page's foot, over the keyboard. */
export function EditBar({ label, end, children }: { label: string; /** Stays in view at the right while the rest scrolls. */ end?: ReactNode; children: ReactNode }) {
  return (
    <View accessibilityRole="toolbar" accessibilityLabel={label} className="flex-row items-center">
      <ScrollView
        horizontal
        className="flex-1"
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="always"
        contentContainerClassName="min-h-11 grow flex-row items-center gap-1.5 px-3"
      >
        {children}
      </ScrollView>
      {end ? <View className="flex-row items-center border-l-[0.5px] border-charcoal-border px-2">{end}</View> : null}
    </View>
  );
}

/** The space between two groups of tools. */
export function EditBarGap() {
  return <View className="h-4 w-px bg-charcoal-border-strong" />;
}
