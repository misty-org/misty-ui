import { Check } from "lucide-react-native";
import { View } from "react-native";
import { Icon, useIconSize } from "../icons/Icon";
import { cn } from "../lib/class_names";

/** The box on a row in a list where several can be picked. It grows with the text beside it. */
export function CheckMark({ checked }: { checked: boolean }) {
  const size = useIconSize();
  return (
    <View style={{ width: size, height: size }} className={cn("items-center justify-center rounded-sm border", checked ? "border-cream-bright bg-cream-bright" : "border-cream-muted")}>
      {checked ? <Icon icon={Check} size={13} color="charcoal-bg" /> : null}
    </View>
  );
}
