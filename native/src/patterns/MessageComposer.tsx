import { ArrowUp, Check, Mic, Square, X } from "lucide-react-native";
import type { ReactNode, Ref } from "react";
import { TextInput, View, type TextInputInstance } from "react-native";
import { IconButton } from "../controls/IconButton";
import { Text } from "../display/Text";
import { useThemeColor } from "../lib/theme";

export type ComposerDictation = {
  phase: "idle" | "starting" | "listening" | "finishing";
  /** What was heard so far. It isn't in the text yet, and can still change. */
  words: string;
  problem?: string;
  /** Starts it, or ends it and puts the words in the text. */
  onToggle: () => void;
  onCancel: () => void;
};

export type MessageComposerProps = {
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
  /** Where the next letter goes, for suggestions that finish the word being typed. `start` is before it when words are selected. */
  onCaret?: (position: number, start: number) => void;
  /** Left out where nothing can be dictated. */
  dictation?: ComposerDictation;
};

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
  dictation,
}: MessageComposerProps) {
  const muted = useThemeColor("cream-muted");
  const bright = useThemeColor("cream-bright");
  const empty = !value.trim() && !ready;
  const stops = Boolean(onStop) && empty;
  const speaking = dictation && dictation.phase !== "idle";
  const send = (
    <IconButton
      label={stops ? "Stop" : sendLabel}
      icon={stops ? Square : ArrowUp}
      variant={stops ? "secondary" : "primary"}
      disabled={speaking || (!stops && (empty || held))}
      onPress={stops ? onStop : onSend}
    />
  );
  const button = dictation ? (
    <View className="flex-row items-center gap-1.5">
      {speaking ? <IconButton label="Cancel dictation" icon={X} onPress={dictation.onCancel} /> : null}
      <IconButton
        label={dictation.phase === "listening" ? "Finish dictation" : "Dictate"}
        icon={dictation.phase === "listening" ? Check : Mic}
        active={dictation.phase === "listening"}
        disabled={dictation.phase === "starting" || dictation.phase === "finishing"}
        onPress={dictation.onToggle}
      />
      {send}
    </View>
  ) : (
    send
  );
  const field = (
    <TextInput
      ref={inputRef}
      multiline
      value={value}
      onChangeText={onChangeText}
      placeholder={prompt}
      onSelectionChange={onCaret && (({ nativeEvent: { selection } }) => onCaret(selection.end, selection.start))}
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
      {speaking ? (
        <Text accessibilityLiveRegion="polite" numberOfLines={3} ellipsizeMode="head" size="meta" tone="muted" className="px-1 pt-1 pb-0.5">
          {dictation.words || (dictation.phase === "finishing" ? "Writing it down" : "Listening")}
        </Text>
      ) : dictation?.problem ? (
        <Text accessibilityLiveRegion="polite" size="meta" tone="danger" className="px-1 pt-1 pb-0.5">{dictation.problem}</Text>
      ) : null}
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
