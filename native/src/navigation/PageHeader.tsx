import { ChevronDown, ChevronLeft, X } from "lucide-react-native";
import type { ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { IconButton } from "../controls/IconButton";
import { Press } from "../controls/Press";
import { Text } from "../display/Text";
import { Icon } from "../icons/Icon";
import { useFirstInPane } from "../layout/Pane";
import { cn } from "../lib/class_names";

/** The bar over a pushed page: Back, what the page is, and its own controls. */
export function PageHeader({
  title,
  line,
  leading,
  onBack,
  onPress,
  actions,
}: {
  title: string;
  line?: string;
  /** The page's own glyph or face, before its name. */
  leading?: ReactNode;
  /** Left out while the page can't be left, such as before backup codes are saved. */
  onBack?: () => void;
  /** Opens what the page is about, such as a person's profile. */
  onPress?: () => void;
  actions?: ReactNode;
}) {
  const { top } = useSafeAreaInsets();
  const first = useFirstInPane();
  // A step back inside the page still shows. Only leaving it does not.
  const leaves = Boolean(onBack) && first?.leave === onBack;
  const back = leaves && !first?.closes ? undefined : onBack;
  const spoken = line ? `${title}, ${line}` : title;
  const middle = cn("min-w-0 flex-1 flex-row items-center gap-2 rounded-lg py-0.5", !back && "pl-2");
  const inside = (
    <>
      {leading}
      <View className="min-w-0 flex-1">
        <Text oneLine tone="bright" weight="semibold">{title}</Text>
        {line ? <Text oneLine size="caption" tone="muted">{line}</Text> : null}
      </View>
    </>
  );
  return (
    <View style={{ paddingTop: top }} className="border-b-[0.5px] border-charcoal-border bg-charcoal-bg">
      <View className="min-h-12 flex-row items-center gap-2 px-2 py-1">
        {back ? <IconButton label={leaves ? "Close" : "Back"} icon={leaves ? X : ChevronLeft} onPress={back} /> : null}
        {onPress ? (
          <Press accessibilityLabel={spoken} className={middle} onPress={onPress}>{inside}</Press>
        ) : (
          <View accessible accessibilityRole="header" accessibilityLabel={spoken} className={middle}>{inside}</View>
        )}
        {actions}
      </View>
    </View>
  );
}

/**
 * A tab's name in the display type, with its controls at the end of the line. With `onPress` the
 * name is a choice, such as which Space is open, and shows a chevron.
 */
export function PageTitle({
  title,
  actions,
  onPress,
}: {
  title: string;
  actions?: ReactNode;
  onPress?: () => void;
}) {
  const name = (
    <Text oneLine size="display" tone="bright" weight="semibold" accessibilityRole="header" className="shrink">
      {title}
    </Text>
  );
  return (
    <View className="min-h-11 flex-row items-center gap-1 pt-3 pr-3 pb-1 pl-4">
      <View className="min-w-0 flex-1 flex-row">
        {onPress ? (
          <Press
            accessibilityLabel={title}
            className="-ml-1.5 min-w-0 shrink flex-row items-center gap-1.5 rounded-lg px-1.5"
            onPress={onPress}
          >
            {name}
            <Icon icon={ChevronDown} size="leading" color="cream-muted" />
          </Press>
        ) : (
          name
        )}
      </View>
      {actions}
    </View>
  );
}
