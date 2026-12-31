import { useCallback } from "react";
import { Press } from "../controls/Press";
import { Markdown, type MarkdownProps } from "./Markdown";

/** What a task is about. Its checklist can be ticked in place, which gives back the changed text, and a press elsewhere writes on. */
export function TaskDescription({ text, onChange, onPress, ...ways }: Omit<MarkdownProps, "onCheck" | "selectable"> & { onChange: (text: string) => void; onPress?: () => void }) {
  const tick = useCallback(
    (at: number) => onChange(text.split("\n").map((line, index) => (index === at ? line.replace(/\[( |x|X)\]/, (box) => (box === "[ ]" ? "[x]" : "[ ]")) : line)).join("\n")),
    [onChange, text],
  );
  return (
    // Its boxes and links are read one by one, so the whole isn't one button to VoiceOver.
    <Press accessible={false} disabled={!onPress} wash="" onPress={onPress}>
      <Markdown {...ways} text={text} selectable={false} onCheck={tick} />
    </Press>
  );
}
