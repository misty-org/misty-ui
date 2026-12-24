import { ChevronDown, ChevronRight, Folder } from "lucide-react-native";
import { View } from "react-native";
import { Press } from "../controls/Press";
import type { RowActions } from "../controls/SwipeRow";
import { FileKindMark, type FileKind } from "../display/FileKindMark";
import { Text } from "../display/Text";
import { Icon } from "../icons/Icon";
import { cn } from "../lib/class_names";
import { useLargeText } from "../lib/large_text";

export type ExplorerRowProps = RowActions & {
  name: string;
  /** What kind of file it is. A folder has none. */
  kind?: FileKind;
  /** The folder it is in, when that isn't the page's own. */
  folder?: string;
  /** Left out of Git, so it is quieter. */
  ignored?: boolean;
  /** A line of the file that holds what was searched for, and which part of it does. */
  found?: { line: number; text: string; highlight?: [number, number] };
  /** The row before it found a line in the same file, so only the line is shown. */
  same?: boolean;
  /** How deep it is in a tree, for a folder and its files under each other. */
  depth?: number;
  /** Given for a folder in a tree: whether what is in it shows. */
  expanded?: boolean;
  /** It is the one that is open next to the tree. */
  selected?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
};

/** What stands before a match, short enough that the match is on the screen. */
const before = 24;

/** A file or a folder in a workspace. */
export function ExplorerRow({ name, kind, folder, ignored, found, same, depth = 0, expanded, selected, onPress, onLongPress, ...rowActions }: ExplorerRowProps) {
  const large = useLargeText();
  const [from, to] = found?.highlight ?? [0, 0];
  const start = Math.max(0, from - before);
  const line = found && {
    head: (start ? "…" : "") + (start ? found.text.slice(start, from) : found.text.slice(0, from).trimStart()),
    match: found.text.slice(from, to),
    tail: (to ? found.text.slice(to) : found.text).trimEnd(),
  };
  return (
    <Press
      {...rowActions}
      scrolls
      accessibilityLabel={[name, kind ? undefined : "folder", folder && `in ${folder}`, ignored && "ignored by Git", found && `line ${found.line}, ${found.text.trim()}`].filter(Boolean).join(", ")}
      accessibilityState={{ expanded, selected }}
      wash="bg-row-active"
      style={depth ? { paddingLeft: 16 + Math.min(depth, 12) * 14 } : undefined}
      className={cn("flex-row items-center gap-3 px-4", selected ? "bg-row-active" : "bg-charcoal-bg", same ? "min-h-10 py-1" : "min-h-12 py-1.5")}
      onPress={onPress}
      onLongPress={onLongPress}
    >
      <View className="w-[22px] items-center">
        {same ? null : kind ? <FileKindMark bare kind={kind} /> : <Icon icon={Folder} color="cream-muted" />}
      </View>
      <View className="min-w-0 flex-1">
        {same ? null : <Text oneLine={!large} tone={ignored ? "muted" : "default"}>{name}</Text>}
        {folder && !same ? <Text oneLine ellipsizeMode="head" size="caption" tone="muted">{folder}</Text> : null}
        {line ? (
          <Text mono oneLine size="caption" tone="muted">
            {line.head}
            <Text mono size="caption" tone="bright" weight="semibold">{line.match}</Text>
            {line.tail}
          </Text>
        ) : null}
      </View>
      {found ? <Text size="caption" tone="muted" className="tabular-nums">{found.line}</Text> : kind ? null : <Icon icon={expanded ? ChevronDown : ChevronRight} size="detail" color="cream-muted" />}
    </Press>
  );
}
