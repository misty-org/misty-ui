import { ArrowUp, Square } from "lucide-react-native";
import type { ReactNode, Ref } from "react";
import { TextInput, View, type TextInputInstance } from "react-native";
import { IconButton } from "../controls/IconButton";
import { useThemeColor } from "../lib/theme";

/** Every chat's message box: a card at the foot of the page, its text over one line of controls. */
export function MessageComposer({
  value,
  onChangeText,
  prompt,
  onSend,
  sendLabel = "Send",
  onStop,
  held,
  ready,
  leading,
  items,
  context,
  inputRef,
  onCaret,
}: {
  value: string;
  onChangeText: (value: string) => void;
  prompt: string;
  onSend: () => void;
  /** What the button does, for VoiceOver, when it isn't sending. */
  sendLabel?: string;
  /** Given while the agent works: with nothing typed, the button stops it. */
  onStop?: () => void;
  /** The message can't go yet, such as while a file is being added. */
  held?: boolean;
  /** There is something to send without words, such as a file. */
  ready?: boolean;
  /** A button before the text, where there are no controls under it. */
  leading?: ReactNode;
  /** The controls under the text. Without any, Send sits beside it. */
  items?: ReactNode;
  /** What the message goes with, over its text, such as the message it answers. */
  context?: ReactNode;
  inputRef?: Ref<TextInputInstance>;
  /** Where the next letter goes, for suggestions that finish the word being typed. */
  onCaret?: (position: number) => void;
}) {
  const muted = useThemeColor("cream-muted");
  const bright = useThemeColor("cream-bright");
  const empty = !value.trim() && !ready;
  const stops = Boolean(onStop) && empty;
  const button = (
    <IconButton
      label={stops ? "Stop" : sendLabel}
      icon={stops ? Square : ArrowUp}
      variant={stops ? "secondary" : "primary"}
      disabled={!stops && (empty || held)}
      onPress={stops ? onStop : onSend}
    />
  );
  const field = (
    <TextInput
      ref={inputRef}
      multiline
      value={value}
      onChangeText={onChangeText}
      placeholder={prompt}
      onSelectionChange={onCaret && (({ nativeEvent: { selection } }) => onCaret(selection.end))}
      accessibilityLabel={prompt}
      placeholderTextColor={muted}
      selectionColor={bright}
      className="max-h-40 min-h-9 min-w-0 px-1 py-2 font-sans text-[16px] text-cream"
      style={items ? undefined : { flex: 1 }}
    />
  );
  return (
    <View className="mx-3 rounded-xl border-[0.5px] border-charcoal-border-strong bg-composer px-2 pt-1.5 pb-2">
      {context}
      {items ? (
        <>
          {field}
          <View className="flex-row items-center gap-2">
            <View className="min-w-0 flex-1 flex-row items-center gap-2">{items}</View>
            {button}
          </View>
        </>
      ) : (
        <View className="flex-row items-end gap-2">
          {leading ? <View className="pb-0.5">{leading}</View> : null}
          {field}
          <View className="pb-0.5">{button}</View>
        </View>
      )}
    </View>
  );
}
