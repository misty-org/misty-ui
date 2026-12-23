import { Ellipsis } from "lucide-react-native";
import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { Button } from "../controls/Button";
import { IconButton } from "../controls/IconButton";
import { Text } from "../display/Text";

/** A plan the agent wrote, to read and answer. A long one opens in full only when asked. */
export function PlanCard({
  title,
  status,
  long,
  onMore,
  actions,
  children,
}: {
  title: string;
  /** How it stands once nothing waits, such as "Approved". */
  status?: string;
  /** Whether there is more than the card first shows. */
  long: boolean;
  /** Opens what else can be done with it, such as copying. */
  onMore?: () => void;
  /** Its answers. They stay outside what folds, so they are never cut off. */
  actions?: ReactNode;
  children: (whole: boolean) => ReactNode;
}) {
  const [whole, setWhole] = useState(false);
  return (
    <View className="overflow-hidden rounded-xl border-[0.5px] border-charcoal-border-strong bg-composer">
      <View className="min-h-11 flex-row items-center gap-2 border-b-[0.5px] border-charcoal-border-strong py-1 pr-1.5 pl-4">
        <Text tone="bright" weight="medium" numberOfLines={2} accessibilityRole="header" className="min-w-0 flex-1">{title}</Text>
        {status ? <Text size="meta" tone="muted">{status}</Text> : null}
        {onMore ? <IconButton label="Plan actions" icon={Ellipsis} onPress={onMore} /> : null}
      </View>
      <View className="px-4 py-3">{children(whole || !long)}</View>
      {long ? <Button variant="quiet" label={whole ? "Show less" : "Show the whole plan"} className="mx-2 mb-2 self-start" onPress={() => setWhole(!whole)} /> : null}
      {actions ? <View className="flex-row flex-wrap items-center justify-end gap-2 border-t-[0.5px] border-charcoal-border-strong p-3">{actions}</View> : null}
    </View>
  );
}
