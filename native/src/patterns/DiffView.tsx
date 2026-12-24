import { memo, useCallback, useMemo, useState, type ReactElement, type ReactNode } from "react";
import { FlatList, Pressable, ScrollView, View } from "react-native";
import type { DiffInput } from "../../../src/patterns/diff_input";
import { diffRows, parseDiff, type DiffLineRef, type DiffRow } from "../../../src/patterns/diff_model";
import { Text } from "../display/Text";
import { cn } from "../lib/class_names";
import { useDiffColors } from "../lib/diff_colors";
import { hidden } from "../lib/hidden";
import { keyboardDismissMode } from "../lib/keyboard";

type Line = Exclude<DiffRow, { kind: "gap" }>;

const signs = {
  context: { sign: " ", spoken: "" },
  added: { sign: "+", spoken: "Added" },
  removed: { sign: "−", spoken: "Removed" },
} as const;
const unchanged = { row: "", text: "text-cream-muted", word: "" } as const;

/** A tab is two spaces wide here: a phone has no room for more. */
const shownText = (text: string) => text.replaceAll("\t", "  ");

/** The line a note or a comment belongs to, as the review counts it. */
export const lineRef = (line: Line): DiffLineRef =>
  line.kind === "removed" ? { side: "old", line: line.old ?? 0 } : { side: "new", line: line.new ?? 0 };

const CodeRow = memo(function CodeRow({ line, digits, wide, active, onPress }: { line: Line; digits: number; wide?: boolean; active?: boolean; onPress?: (at: DiffLineRef) => void }) {
  const colors = useDiffColors();
  const look = line.kind === "context" ? unchanged : colors[line.kind];
  const { sign, spoken: kind } = signs[line.kind];
  const at = lineRef(line);
  const words = (
    <View className={cn("flex-row px-2", look.row, active && "bg-row-active")}>
      <Text mono size="micro" tone="muted" style={{ minWidth: digits * 8 }} className="pt-[2px] text-right tabular-nums">{at.line}</Text>
      <Text mono size="caption" tone={null} className={cn("w-5 text-center", look.text)}>{sign}</Text>
      <Text mono selectable={!onPress} size="caption" numberOfLines={wide ? 1 : undefined} className={wide ? undefined : "min-w-0 flex-1"}>
        {line.parts?.map((part, index) => (
          <Text key={index} mono size={null} tone={null} className={part.changed ? look.word : undefined}>{shownText(part.text)}</Text>
        )) ?? (shownText(line.text) || " ")}
      </Text>
    </View>
  );
  const spoken = `${kind ? `${kind}, line` : "Line"} ${at.line}: ${line.text.trim() || "empty"}`;
  if (!onPress) return <View accessible accessibilityLabel={spoken}>{words}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={spoken} accessibilityHint="Comments on this line" onPress={() => onPress(at)}>{words}</Pressable>
  );
});

function Gap({ lines }: { lines: number }) {
  return (
    <View className="border-y-[0.5px] border-charcoal-border bg-row-hover px-3 py-1">
      <Text size="caption" tone="muted">{lines === 1 ? "1 unchanged line" : `${lines} unchanged lines`}</Text>
    </View>
  );
}

const widestNumber = (rows: readonly DiffRow[]) =>
  String(rows.reduce((most, row) => (row.kind === "gap" ? most : Math.max(most, row.old ?? 0, row.new ?? 0)), 0)).length;

/** A file's changed lines, or nothing when there are none to show. */
export function useDiffRows(input: DiffInput | undefined, hideWhitespace = false): readonly DiffRow[] {
  return useMemo(() => {
    const diff = input && parseDiff(input, hideWhitespace);
    return diff ? diffRows(diff) : [];
  }, [input, hideWhitespace]);
}

/**
 * One file's changes in one column, on a page of its own. Lines wrap, or scroll sideways together with
 * `wrap` off. Pressing a line comments on it where the page lets it.
 */
export function DiffView({
  rows,
  wrap = true,
  header,
  footer,
  note,
  active,
  onLine,
}: {
  rows: readonly DiffRow[];
  wrap?: boolean;
  /** What goes over the lines and scrolls with them. */
  header?: ReactElement;
  footer?: ReactElement;
  /** What hangs under a line, such as a review comment. */
  note?: (at: DiffLineRef) => ReactNode;
  /** The line that is being commented on. */
  active?: DiffLineRef;
  onLine?: (at: DiffLineRef) => void;
}) {
  const [room, setRoom] = useState(0);
  const [letter, setLetter] = useState(0);
  const digits = useMemo(() => widestNumber(rows), [rows]);
  const longest = useMemo(
    () => (wrap ? 0 : rows.reduce((most, row) => (row.kind === "gap" ? most : Math.max(most, shownText(row.text).length)), 0)),
    [rows, wrap],
  );
  const width = wrap ? undefined : Math.max(room, digits * 8 + 44 + longest * letter);
  const draw = useCallback(
    ({ item }: { item: DiffRow }) => {
      if (item.kind === "gap") return <Gap lines={item.lines} />;
      const at = lineRef(item);
      return (
        <>
          <CodeRow line={item} digits={digits} wide={!wrap} active={active?.side === at.side && active.line === at.line} onPress={onLine} />
          {note ? <View style={wrap ? undefined : { width: room }}>{note(at)}</View> : null}
        </>
      );
    },
    [active, digits, note, onLine, room, wrap],
  );
  const list = (
    <FlatList
      data={rows}
      keyExtractor={(_, index) => String(index)}
      renderItem={draw}
      initialNumToRender={40}
      windowSize={7}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={keyboardDismissMode}
      contentContainerClassName="pb-10"
      style={{ width }}
    />
  );
  return (
    <View className="flex-1" onLayout={(event) => setRoom(event.nativeEvent.layout.width)}>
      <Text
        mono
        size="caption"
        {...hidden()}
        className="absolute opacity-0"
        onLayout={(event) => setLetter(event.nativeEvent.layout.width / 20)}
      >
        {"0".repeat(20)}
      </Text>
      {wrap ? list : <ScrollView horizontal bounces={false} contentContainerClassName="min-w-full">{list}</ScrollView>}
    </View>
  );
}

/** How much of a change is shown inside something else, before it has to be opened. */
const mostInside = 120;

/** A short change inside something that scrolls already, such as an agent's step. */
export function DiffBlock({ input, last }: { input: DiffInput; /** Only this many of its last lines, such as the ones a comment hangs from. */ last?: number }) {
  const every = useDiffRows(input);
  const rows = useMemo(() => (last ? every.filter((row) => row.kind !== "gap").slice(-last) : every), [every, last]);
  const digits = useMemo(() => widestNumber(rows), [rows]);
  const rest = rows.length - mostInside;
  if (!rows.length) return <Text size="meta" tone="muted">No text to show</Text>;
  return (
    <View className="overflow-hidden rounded-md border-[0.5px] border-charcoal-border-strong bg-charcoal-bg">
      {rows.slice(0, mostInside).map((row, index) => (row.kind === "gap" ? <Gap key={index} lines={row.lines} /> : <CodeRow key={index} line={row} digits={digits} />))}
      {rest > 0 ? <Text size="caption" tone="muted" className="px-3 py-1.5">{rest === 1 ? "1 more line" : `${rest} more lines`}</Text> : null}
    </View>
  );
}
