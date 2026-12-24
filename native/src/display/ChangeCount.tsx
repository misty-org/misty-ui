import { cn } from "../lib/class_names";
import { useDiffColors } from "../lib/diff_colors";
import { Text } from "./Text";

/** Lines added and removed. */
export function ChangeCount({ added, removed }: { added: number; removed: number }) {
  const colors = useDiffColors();
  return (
    <Text size="caption" accessibilityLabel={`${added} added, ${removed} removed`} className={cn("tabular-nums", colors.added.text)}>
      +{added}
      {removed ? <Text size="caption" className={cn("tabular-nums", colors.removed.text)}> −{removed}</Text> : null}
    </Text>
  );
}
