import { Ban } from "lucide-react-native";
import { ScrollView, View } from "react-native";
import { SectionHeading } from "../layout/SectionHeading";
import { Icon } from "../icons/Icon";
import { cn } from "../lib/class_names";
import { Press } from "./Press";

export type Swatch = {
  /** Its name, for VoiceOver. */
  name: string;
  /** A color that goes in the person's file. Without one, it takes the color away. */
  color?: string;
};

/** Colors for something in a file, in one line that scrolls sideways. */
export function SwatchRow({ label, value, swatches, onChange }: { label: string; value?: string; swatches: readonly Swatch[]; onChange: (color?: string) => void }) {
  const now = value?.toLowerCase();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label}>
      <SectionHeading title={label} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always" contentContainerClassName="gap-2 px-4 py-1">
        {swatches.map(({ name, color }) => {
          const picked = (color?.toLowerCase() ?? "") === (now ?? "");
          return (
            <Press
              key={name}
              scrolls
              hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
              accessibilityRole="radio"
              accessibilityLabel={name}
              accessibilityState={{ checked: picked }}
              wash="rounded-full bg-control-active"
              className={cn("size-9 items-center justify-center rounded-full border-2", picked ? "border-cream-bright" : "border-transparent")}
              onPress={() => onChange(color)}
            >
              {color ? (
                <View style={{ backgroundColor: color }} className="size-6.5 rounded-full border-[0.5px] border-charcoal-border-strong" />
              ) : (
                <Icon icon={Ban} color="cream-muted" />
              )}
            </Press>
          );
        })}
      </ScrollView>
    </View>
  );
}
