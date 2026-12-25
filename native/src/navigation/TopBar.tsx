import type { ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useInPane } from "../layout/Pane";
import { Walkers } from "../layout/Walkers";
import { cn } from "../lib/class_names";

/** The bar across the top of the app: a control at each end and the person's agents between them. */
export function TopBar({
  leading,
  trailing,
  walkers,
  paused,
}: {
  leading: ReactNode;
  trailing: ReactNode;
  walkers: readonly string[];
  paused?: boolean;
}) {
  const { top } = useSafeAreaInsets();
  // Beside a page its line meets the one under that page's header.
  const inPane = useInPane();
  return (
    <View style={{ paddingTop: top }} className="border-b-[0.5px] border-charcoal-border bg-charcoal-bg">
      <View className={cn("h-11 flex-row items-center gap-2 px-3", inPane && "h-12")}>
        {leading}
        <Walkers ids={walkers} paused={paused} />
        {trailing}
      </View>
    </View>
  );
}
