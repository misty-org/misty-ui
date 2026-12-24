import { View } from "react-native";
import { Button } from "../controls/Button";
import { ButtonPair } from "../controls/ButtonPair";
import { TextField } from "../controls/TextField";
import { Text } from "../display/Text";

/** Asks for a change to the selected code. It sits above the keyboard, so the code stays in sight. */
export function InlineEditBox({
  value,
  onChange,
  selection,
  source,
  problem,
  busy,
  onCancel,
  onSubmit,
}: {
  value: string;
  onChange: (value: string) => void;
  /** Which lines, such as "Lines 4–9". */
  selection: string;
  /** Who makes the change: a model's name or "Your agent". */
  source: string;
  problem?: string;
  busy?: boolean;
  /** Also stops a change that is being made. */
  onCancel: () => void;
  onSubmit: () => void;
}) {
  return (
    <View accessibilityLabel="Edit with AI" className="gap-2 border-t-[0.5px] border-charcoal-border bg-charcoal-bg px-3 pt-2.5 pb-2">
      <View className="flex-row flex-wrap justify-between gap-x-3">
        <Text size="meta" weight="medium" tone="bright">{selection}</Text>
        <Text oneLine size="meta" tone="muted" className="min-w-0 shrink">{source}</Text>
      </View>
      <TextField label="What should change?" autoFocus multiline editable={!busy} value={value} onChangeText={onChange} className="max-h-28" />
      {problem ? <Text accessibilityRole="alert" size="meta" tone="danger">{problem}</Text> : null}
      <ButtonPair>
        <Button variant="secondary" label={busy ? "Stop" : "Cancel"} onPress={onCancel} />
        <Button variant="primary" label="Edit" busy={busy} disabled={!value.trim()} onPress={onSubmit} />
      </ButtonPair>
    </View>
  );
}
