import { useWindowDimensions, View } from "react-native";
import * as Haptics from "expo-haptics";
import { CheckMark } from "../controls/CheckMark";
import { Press } from "../controls/Press";
import { Text } from "../display/Text";
import { MessageText } from "./MessageText";

const item = /^\s*[-*+]\s+\[( |x|X)\]\s+(.*)$/;
const bullet = /^\s*[-*+]\s+(.*)$/;

type Part =
  | { kind: "text"; text: string }
  | { kind: "bullet"; text: string }
  | { kind: "check"; text: string; done: boolean; line: number };

function partsOf(text: string): Part[] {
  const parts: Part[] = [];
  let fenced = false;
  text.split("\n").forEach((words, line) => {
    if (words.trimStart().startsWith("```")) fenced = !fenced;
    const check = fenced ? null : item.exec(words);
    const point = fenced ? null : bullet.exec(words);
    const last = parts.at(-1);
    if (check) parts.push({ kind: "check", text: check[2]!, done: check[1] !== " ", line });
    else if (point) parts.push({ kind: "bullet", text: point[1]! });
    else if (last?.kind === "text") last.text += `\n${words}`;
    else parts.push({ kind: "text", text: words });
  });
  return parts.filter((part) => part.text.trim());
}

/** What a task is about. Its checklist can be ticked in place, which gives back the changed text. */
export function TaskDescription({ text, onChange, onPress }: { text: string; onChange: (text: string) => void; onPress?: () => void }) {
  // As tall as one line of body text, so a box stands beside the first line of its words.
  const firstLine = 24 * useWindowDimensions().fontScale;
  const tick = (line: number, done: boolean) => {
    void Haptics.selectionAsync();
    onChange(text.split("\n").map((words, at) => (at === line ? words.replace(/\[( |x|X)\]/, done ? "[ ]" : "[x]") : words)).join("\n"));
  };
  return (
    <View>
      {partsOf(text).map((part, index) =>
        part.kind === "check" ? (
          <Press
            key={index}
            scrolls
            accessibilityRole="checkbox"
            accessibilityLabel={part.text}
            accessibilityState={{ checked: part.done }}
            wash="rounded-lg bg-row-active"
            className="-mx-2 min-h-10 flex-row items-start gap-3 rounded-lg px-2 py-2"
            onPress={() => tick(part.line, part.done)}
          >
            <View style={{ height: firstLine }} className="justify-center"><CheckMark checked={part.done} /></View>
            <Text size="body" tone={part.done ? "muted" : "default"} className="min-w-0 flex-1">{part.text}</Text>
          </Press>
        ) : (
          <Press key={index} disabled={!onPress} accessibilityHint="Edits the description" wash="" className="flex-row gap-2 py-1" onPress={onPress}>
            {part.kind === "bullet" ? <Text size="body" tone="muted">•</Text> : null}
            <View className="min-w-0 flex-1"><MessageText text={part.text} /></View>
          </Press>
        ),
      )}
    </View>
  );
}
