import * as Haptics from "expo-haptics";
import { Check, Copy } from "lucide-react-native";
import type { Blockquote, Code, Image, List, ListItem, Paragraph, PhrasingContent, RootContent, Table, TableCell } from "mdast";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { createContext, Fragment, memo, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Linking, ScrollView, View } from "react-native";
import { unified } from "unified";
import { CheckMark } from "../controls/CheckMark";
import { IconButton } from "../controls/IconButton";
import { Press } from "../controls/Press";
import { Text, type TextSize } from "../display/Text";
import { cn } from "../lib/class_names";

const parser = unified().use(remarkParse).use(remarkGfm);

export type MarkdownProps = {
  text: string;
  /** Puts code on the clipboard. Without it, code has no Copy button. */
  onCopy?: (code: string) => void;
  /** Opens a link that is not on the web, such as a file's path. The web's open in the browser. */
  onLink?: (url: string) => void;
} & Extras;

/** What a task's words can do besides. A page of plain Markdown needs none of it. */
type Extras = {
  /** Ticks the checklist item on this line, or takes its tick away. */
  onCheck?: (line: number) => void;
  /** Draws a picture by its address. Without it, or when it gives nothing, a picture is a link. */
  drawImage?: (image: { url: string; alt: string; title: string }) => ReactNode;
  /** People who can be mentioned: "Ana Ruiz" for "@Ana Ruiz". */
  mentions?: readonly string[];
  onMention?: (name: string) => void;
  /** What a task's key such as "WEB-12" opens, or nothing when no task has it. */
  openKey?: (key: string) => (() => void) | undefined;
  /** Words can be selected unless they are inside something that is pressed. */
  selectable?: boolean;
};

const More = createContext<Extras>({});

/** What an agent or a file wrote in Markdown: headings, lists, tables, quotes and code. */
export const Markdown = memo(function Markdown({ text, onCopy, onLink, onCheck, drawImage, mentions, onMention, openKey, selectable = true }: MarkdownProps) {
  const blocks = useMemo(() => parser.parse(text).children, [text]);
  const more = useMemo(() => ({ onCheck, drawImage, mentions, onMention, openKey, selectable }), [drawImage, mentions, onCheck, onMention, openKey, selectable]);
  return <More value={more}><Blocks of={blocks} onCopy={onCopy} onLink={onLink} /></More>;
});

type Doing = Pick<MarkdownProps, "onCopy" | "onLink">;

function Blocks({ of, tight, ...doing }: Doing & { of: readonly RootContent[]; tight?: boolean }) {
  return (
    <View className={tight ? "gap-1" : "gap-3"}>
      {of.map((block, index) => <Block key={index} block={block} first={!index} {...doing} />)}
    </View>
  );
}

const headings: Record<number, TextSize> = { 1: "display", 2: "title", 3: "page" };

function Block({ block, first, ...doing }: Doing & { block: RootContent; first: boolean }) {
  const { selectable } = useContext(More);
  switch (block.type) {
    case "heading":
      return (
        <Text selectable={selectable} accessibilityRole="header" size={headings[block.depth] ?? "body"} tone="bright" weight="semibold" className={first ? undefined : "pt-2"}>
          <Inline of={block.children} onLink={doing.onLink} />
        </Text>
      );
    case "paragraph":
      return <Prose paragraph={block} onLink={doing.onLink} />;
    case "list":
      return <Items list={block} {...doing} />;
    case "code":
      return <CodePanel code={block} onCopy={doing.onCopy} />;
    case "table":
      return <Grid table={block} onLink={doing.onLink} />;
    case "blockquote":
      return <Quote quote={block} {...doing} />;
    case "thematicBreak":
      return <View className="my-1 h-[0.5px] bg-charcoal-border-strong" />;
    case "html":
      return <Text selectable={selectable} size="body" tone="muted">{block.value}</Text>;
    default:
      return null;
  }
}

function Prose({ paragraph, onLink }: { paragraph: Paragraph } & Pick<Doing, "onLink">) {
  const { drawImage, selectable } = useContext(More);
  const words = (of: readonly PhrasingContent[]) => <Text selectable={selectable} size="body"><Inline of={of} onLink={onLink} /></Text>;
  const drawn = (image: Image) => drawImage?.({ url: image.url, alt: image.alt ?? "", title: image.title ?? "" });
  if (!paragraph.children.some((node) => node.type === "image" && drawn(node))) return words(paragraph.children);
  // A picture has a line of its own, between the words before and after it.
  const parts: ({ picture: ReactNode } | { words: PhrasingContent[] })[] = [];
  for (const node of paragraph.children) {
    const picture = node.type === "image" ? drawn(node) : undefined;
    const last = parts.at(-1);
    if (picture) parts.push({ picture });
    else if (last && "words" in last) last.words.push(node);
    else parts.push({ words: [node] });
  }
  return (
    <View className="gap-2">
      {parts.map((part, index) => <Fragment key={index}>{"picture" in part ? part.picture : plain(part.words).trim() ? words(part.words) : null}</Fragment>)}
    </View>
  );
}

function Quote({ quote, ...doing }: Doing & { quote: Blockquote }) {
  return (
    <View className="border-l-2 border-charcoal-border-strong pl-3 opacity-80">
      <Blocks of={quote.children} {...doing} />
    </View>
  );
}

function Items({ list, ...doing }: Doing & { list: List }) {
  const first = list.start ?? 1;
  return (
    <View className={list.spread ? "gap-3" : "gap-1.5"}>
      {list.children.map((item, index) => (
        <Item key={index} item={item} mark={list.ordered ? `${first + index}.` : "•"} spread={Boolean(list.spread)} {...doing} />
      ))}
    </View>
  );
}

function Item({ item, mark, spread, ...doing }: Doing & { item: ListItem; mark: string; spread: boolean }) {
  const { onCheck } = useContext(More);
  const task = typeof item.checked === "boolean";
  const line = item.position?.start.line;
  const inside = (
    <>
      {task ? (
        <View className="min-h-6 min-w-5 items-center justify-center"><CheckMark checked={item.checked ?? false} /></View>
      ) : (
        <Text size="body" tone="muted" className="min-w-5 text-right tabular-nums">{mark}</Text>
      )}
      <View className="min-w-0 flex-1"><Blocks of={item.children} tight={!spread} {...doing} /></View>
    </>
  );
  if (task && onCheck && line)
    return (
      <Press
        scrolls
        // Only its box is one thing to VoiceOver when it holds a list of its own.
        accessible={!item.children.some((child) => child.type === "list")}
        accessibilityRole="checkbox"
        accessibilityLabel={item.children.map((child) => (child.type === "paragraph" ? plain(child.children) : "")).join(" ").trim()}
        accessibilityState={{ checked: item.checked ?? false }}
        wash="rounded-lg bg-row-active"
        className="-mx-2 flex-row gap-2 rounded-lg px-2 py-1"
        onPress={() => {
          void Haptics.selectionAsync();
          onCheck(line - 1);
        }}
      >
        {inside}
      </Press>
    );
  return (
    <View
      accessible={task || undefined}
      accessibilityState={task ? { checked: item.checked ?? false } : undefined}
      className="flex-row gap-2"
    >
      {inside}
    </View>
  );
}

/** Code as it was written. Long lines are scrolled to, never wrapped. */
function CodePanel({ code, onCopy }: { code: Code } & Pick<Doing, "onCopy">) {
  const { selectable } = useContext(More);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);
  const copy = () => {
    onCopy?.(code.value);
    void Haptics.selectionAsync();
    setCopied(true);
  };
  return (
    <View className="overflow-hidden rounded-lg border-[0.5px] border-charcoal-border-strong bg-row-hover">
      {code.lang || onCopy ? (
        <View className="min-h-8 flex-row items-center justify-between border-b-[0.5px] border-charcoal-border-strong pl-3">
          <Text size="caption" tone="muted">{code.lang ?? ""}</Text>
          {onCopy ? <IconButton label={copied ? "Copied" : "Copy code"} icon={copied ? Check : Copy} onPress={copy} /> : null}
        </View>
      ) : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Text selectable={selectable} mono size="caption" className="px-3 py-2.5">{code.value}</Text>
      </ScrollView>
    </View>
  );
}

const widest = 24;

const plain = (nodes: readonly PhrasingContent[]): string =>
  nodes.map((node) => ("children" in node ? plain(node.children) : "value" in node ? node.value : "")).join("");

/** A table that scrolls sideways. Each column is as wide as its longest cell, up to a readable width. */
function Grid({ table, onLink }: { table: Table } & Pick<Doing, "onLink">) {
  const { selectable } = useContext(More);
  const [head, ...rows] = table.children;
  const columns = (head?.children ?? []).map((_, column) =>
    Math.min(widest, Math.max(4, ...table.children.map((row) => plain(row.children[column]?.children ?? []).length))),
  );
  const row = (cells: readonly TableCell[], index: number) => (
    <View key={index} className={cn("flex-row", index > 0 && "border-t-[0.5px] border-charcoal-border-strong")}>
      {columns.map((width, column) => (
        <View key={column} style={{ width: width * 8.5 + 27 }} className={cn("px-3 py-2", column > 0 && "border-l-[0.5px] border-charcoal-border-strong")}>
          <Text
            selectable={selectable}
            size="meta"
            tone={index ? "default" : "bright"}
            weight={index ? "normal" : "medium"}
            style={{ textAlign: table.align?.[column] ?? "left" }}
          >
            <Inline of={cells[column]?.children ?? []} onLink={onLink} />
          </Text>
        </View>
      ))}
    </View>
  );
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View className="overflow-hidden rounded-lg border-[0.5px] border-charcoal-border-strong">
        {[head, ...rows].map((each, index) => row(each?.children ?? [], index))}
      </View>
    </ScrollView>
  );
}

const taskKey = "\\b[A-Z][A-Z0-9]{1,4}-\\d+\\b";
const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Plain words, with the people and the tasks they name to press. */
function Words({ text }: { text: string }): ReactNode {
  const { mentions = [], onMention, openKey } = useContext(More);
  if (!mentions.length && !openKey) return text;
  const names = [...mentions].sort((a, b) => b.length - a.length).map(escaped).join("|");
  const pieces = text.split(new RegExp(`(${[names && `@(?:${names})(?!\\w)`, openKey && taskKey].filter(Boolean).join("|")})`, "g"));
  return pieces.map((piece, index) => {
    const open = index % 2 === 0 ? undefined : piece.startsWith("@") ? () => onMention?.(piece.slice(1)) : openKey?.(piece);
    if (!open) return <Fragment key={index}>{piece}</Fragment>;
    return <Text key={index} size={null} weight="medium" tone="bright" accessibilityRole="link" className="bg-control-hover" onPress={open}>{piece}</Text>;
  });
}

const onTheWeb = /^(https?|mailto):/i;

function Inline({ of, onLink }: { of: readonly PhrasingContent[] } & Pick<Doing, "onLink">): ReactNode {
  const inside = (children: readonly PhrasingContent[]) => <Inline of={children} onLink={onLink} />;
  return of.map((node, index) => {
    switch (node.type) {
      case "text":
        return <Words key={index} text={node.value} />;
      case "strong":
        return <Text key={index} size={null} tone={null} weight="semibold">{inside(node.children)}</Text>;
      case "emphasis":
        return <Text key={index} size={null} tone={null} weight={null} className="italic">{inside(node.children)}</Text>;
      case "delete":
        return <Text key={index} size={null} weight={null} tone="muted" className="line-through">{inside(node.children)}</Text>;
      case "inlineCode":
        return <Text key={index} mono size="meta" tone="bright" weight={null} className="bg-control-hover">{node.value}</Text>;
      case "break":
        return "\n";
      case "link":
      case "image": {
        const web = onTheWeb.test(node.url);
        const words = node.type === "image" ? node.alt || node.url : inside(node.children);
        const open = web ? () => void Linking.openURL(node.url) : onLink && (() => onLink(node.url));
        return (
          <Text key={index} size={null} weight={null} tone="bright" className={open && "underline"} accessibilityRole={open && "link"} onPress={open}>
            {words}
          </Text>
        );
      }
      case "html":
        return /^<br\s*\/?>$/i.test(node.value) ? "\n" : null;
      default:
        return null;
    }
  });
}
