import { Text } from "./Text";

/** Lines added and removed. */
export function ChangeCount({ added, removed }: { added: number; removed: number }) {
  return (
    <Text size="caption" accessibilityLabel={`${added} added, ${removed} removed`} className="tabular-nums text-tone-added">
      +{added}
      {removed ? <Text size="caption" className="tabular-nums text-tone-removed"> −{removed}</Text> : null}
    </Text>
  );
}
