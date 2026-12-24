import { ChevronDown, ChevronUp } from "lucide-react-native";
import { View } from "react-native";
import { Button } from "../controls/Button";
import { IconButton } from "../controls/IconButton";
import { Text } from "../display/Text";

/** An agent's edits in a file that nobody has decided about: go through them, or keep or undo all of them. */
export function ReviewBar({
  summary,
  busy,
  onPrevious,
  onNext,
  onUndo,
  onKeep,
}: {
  /** What the agent did, such as "3 changes" or "New file". */
  summary: string;
  busy?: boolean;
  /** Left out where there is only one thing to look at. */
  onPrevious?: () => void;
  onNext?: () => void;
  onUndo: () => void;
  onKeep: () => void;
}) {
  return (
    <View accessibilityRole="toolbar" accessibilityLabel={`Agent edits, ${summary}`} className="min-h-11 flex-row flex-wrap items-center gap-2 border-b-[0.5px] border-charcoal-border px-3 py-1.5">
      <Text size="meta" weight="medium" tone="bright" className="min-w-0 flex-1">{summary}</Text>
      {onPrevious ? <IconButton label="Previous change" icon={ChevronUp} onPress={onPrevious} /> : null}
      {onNext ? <IconButton label="Next change" icon={ChevronDown} onPress={onNext} /> : null}
      <Button size="sm" variant="quiet" label="Undo" accessibilityLabel="Undo the agent’s edits" disabled={busy} onPress={onUndo} />
      <Button size="sm" variant="secondary" label="Keep" accessibilityLabel="Keep the agent’s edits" busy={busy} onPress={onKeep} />
    </View>
  );
}
