import { Hammer } from "lucide-react-native";
import { View } from "react-native";
import { Text } from "../display/Text";
import { Icon } from "../icons/Icon";

/** A message that says what someone has started on. */
export function ClaimCard({ work }: { work: string }) {
  return (
    <View className="mt-1 gap-1.5 rounded-xl border-[0.5px] border-charcoal-border-strong bg-charcoal-card px-3 py-2.5">
      <View className="flex-row items-center gap-1.5">
        <Icon icon={Hammer} size="detail" color="cream-muted" />
        <Text size="meta" tone="muted" weight="medium">Working on</Text>
      </View>
      <Text size="body">{work}</Text>
    </View>
  );
}
