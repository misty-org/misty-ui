import {
  AppWindow,
  BookOpen,
  Bot,
  Brain,
  ChevronRight,
  CircleCheck,
  CircleDashed,
  CircleMinus,
  CircleX,
  Eye,
  Globe,
  ListTodo,
  MessageCircle,
  Search,
  Send,
  SquarePen,
  Terminal,
  Trash2,
  Wrench,
  type LucideIcon,
} from "lucide-react-native";
import { Children, createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { ScrollView, View } from "react-native";
import Animated, { useAnimatedStyle, withTiming } from "react-native-reanimated";
import type { StepKind } from "../../../src/patterns/step_kinds";
import { taskWords, type TurnTaskState } from "../../../src/patterns/turn_task_words";
import { Press } from "../controls/Press";
import { ChangeCount } from "../display/ChangeCount";
import { StateMark } from "../display/StateMark";
import { Text, type TextTone } from "../display/Text";
import { Icon } from "../icons/Icon";
import { cn } from "../lib/class_names";
import { useLargeText } from "../lib/large_text";
import type { ThemeColor } from "../lib/theme";

export type { StepKind, TurnTaskState };

/** The computer's own glyphs for the same kinds. */
const stepIcons: Record<StepKind, LucideIcon> = {
  command: Terminal,
  read: Eye,
  search: Search,
  edit: SquarePen,
  web: Globe,
  browser: AppWindow,
  tasks: ListTodo,
  agent: Bot,
  delete: Trash2,
  send: Send,
  question: MessageCircle,
  skill: BookOpen,
  thought: Brain,
  finish: CircleCheck,
  other: Wrench,
};

function Chevron({ open }: { open: boolean }) {
  const turn = useAnimatedStyle(() => ({
    transform: [{ rotate: withTiming(open ? "90deg" : "0deg", { duration: 160 }) }],
  }));
  return (
    <Animated.View style={turn}>
      <Icon icon={ChevronRight} size="detail" color="cream-muted" />
    </Animated.View>
  );
}

/** A run of an agent's steps folded behind one quiet line, opening to a table of what it did. */
export function TurnFold({
  summary,
  working,
  children,
}: {
  summary: string;
  /** The agent is in this run now, so it starts open and folds when the turn ends. */
  working?: boolean;
  /** Its rows, in a `ToolList`. */
  children: ReactNode;
}) {
  const [chosen, setChosen] = useState<boolean>();
  const open = chosen ?? Boolean(working);
  return (
    <View className="gap-1">
      <Press
        hitSlop={9}
        wash=""
        accessibilityLabel={summary}
        accessibilityState={{ expanded: open }}
        className="min-h-6 max-w-full flex-row items-center gap-2 self-start"
        onPress={() => setChosen(!open)}
      >
        <Text tone="muted" className="shrink">{summary}</Text>
        <Chevron open={open} />
      </Press>
      {open ? children : null}
    </View>
  );
}

const InTable = createContext(false);

/** Rows split by hairlines in one block with a hairline edge. `plain` drops the block around a step on its own. */
export function ToolList({ children, plain }: { children: ReactNode; plain?: boolean }) {
  if (plain) return <View>{children}</View>;
  return (
    <InTable value>
      <View className="overflow-hidden rounded-lg border-[0.5px] border-charcoal-border-strong">
        {Children.toArray(children).map((child, index) => (
          <View key={index} className={index > 0 ? "border-t-[0.5px] border-charcoal-border-strong" : undefined}>{child}</View>
        ))}
      </View>
    </InTable>
  );
}

export type ToolRowState = "running" | "done" | "failed" | "waiting";
const glyphColors: Record<ToolRowState, ThemeColor> = { running: "cream-muted", done: "cream-muted", failed: "state-failed", waiting: "state-waiting" };
const rowTones: Record<ToolRowState, TextTone> = { running: "working", done: "muted", failed: "failed", waiting: "waiting" };
const spokenStates: Record<ToolRowState, string> = { running: "running", done: "", failed: "failed", waiting: "waiting for you" };

/** One step, read as one sentence after its kind's glyph: what it did, what it acted on, and how it ended. With children it opens to show them. */
export function ToolRow({
  kind,
  name,
  said,
  target = "",
  path,
  lines,
  end,
  state = "done",
  under,
  children,
  onPress,
}: {
  /** What sort of step it is, for its glyph. */
  kind?: StepKind;
  name: string;
  /** The step in the agent's own words. It takes the place of the name and the target. */
  said?: string;
  target?: string;
  /** The target is a file's path, so a long one is cut in its folders and keeps the file's name. */
  path?: boolean;
  lines?: { additions: number; deletions: number } | null;
  end?: string;
  state?: ToolRowState;
  /** A line that shows while the row is closed, such as why the step failed. */
  under?: string;
  children?: ReactNode;
  /** Opens it somewhere else, in place of showing its children here. */
  onPress?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const large = useLargeText();
  const table = useContext(InTable);
  const opens = Boolean(children);
  const press = onPress ?? (opens ? () => setOpen(!open) : undefined);
  const spoken = [said || `${name} ${target}`.trim(), end !== spokenStates[state] && end, spokenStates[state], under].filter(Boolean).join(", ");
  const row = (
    <View className={cn("min-h-8 flex-row items-center gap-2 py-1", table && "px-3 py-1.5", large && "flex-wrap")}>
      {kind ? <Icon icon={stepIcons[kind]} size="detail" color={glyphColors[state]} /> : null}
      {said ? (
        <Text numberOfLines={open ? undefined : 1} tone={state === "done" ? "muted" : rowTones[state]} className={cn("min-w-0 shrink", table && "flex-1")}>{said}</Text>
      ) : (
        <View className={cn("min-w-0 shrink flex-row items-baseline gap-1", table && "flex-1 gap-2")}>
          <Text tone={rowTones[state]} className={table && !large ? "min-w-16" : undefined}>{name}</Text>
          {target ? <Text numberOfLines={open ? undefined : 1} ellipsizeMode={path ? "head" : "tail"} className="min-w-0 shrink">{target}</Text> : null}
        </View>
      )}
      {lines && (lines.additions || lines.deletions) ? <ChangeCount added={lines.additions} removed={lines.deletions} /> : null}
      {end ? <Text size="meta" tone={state === "failed" ? "failed" : "muted"} className="tabular-nums">{end}</Text> : null}
      {press ? <Chevron open={open} /> : null}
    </View>
  );
  return (
    <>
      {press ? (
        <Press scrolls accessibilityLabel={spoken} accessibilityState={opens ? { expanded: open } : undefined} wash="bg-row-active" onPress={press}>{row}</Press>
      ) : (
        <View accessible accessibilityLabel={spoken}>{row}</View>
      )}
      {under && !open ? <Text size="meta" tone="muted" numberOfLines={2} className={table ? "pb-2 pl-9 pr-3" : "pb-1.5 pl-6"}>{under}</Text> : null}
      {open ? <View className={cn("gap-2 bg-row-hover px-3 py-2.5", table ? "border-t-[0.5px] border-charcoal-border-strong" : "mb-2 ml-6 rounded-lg")}>{children}</View> : null}
    </>
  );
}

/** What a step printed, in its own scroller so a long one never fills the page. */
export function ToolOutput({ text, plain }: { text: string; /** Words, not what a command printed. */ plain?: boolean }) {
  return (
    <ScrollView nestedScrollEnabled bounces={false} style={{ maxHeight: 270 }}>
      <Text selectable mono={!plain} size={plain ? "meta" : "caption"} tone="muted">{text}</Text>
    </ScrollView>
  );
}

/** How long since `since`, redrawn each second. */
function Elapsed({ since, words }: { since: number; words: (ms: number) => string }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now - since >= 1000 ? <Text size="meta" tone="muted" className="tabular-nums">{words(now - since)}</Text> : null;
}

/** The one line under a live turn that says what it does now. It is always last. */
export function TurnStatus({
  phrase,
  kind,
  waiting,
  since,
  tookText,
}: {
  phrase: string;
  /** What sort of step is running, for its glyph. Without one it shows how the turn stands. */
  kind?: StepKind;
  /** It waits for the person. */
  waiting?: boolean;
  /** When the step it names began. */
  since?: number;
  tookText: (ms: number) => string;
}) {
  return (
    <View accessible accessibilityLiveRegion="polite" className="min-h-6 flex-row items-center gap-2">
      {kind && !waiting ? <Icon icon={stepIcons[kind]} size="detail" color="cream-muted" /> : <StateMark state={waiting ? "waiting" : "working"} />}
      <Text tone={waiting ? "waiting" : "muted"} numberOfLines={2} className="shrink">{phrase}</Text>
      {since === undefined ? null : <Elapsed key={since} since={since} words={tookText} />}
    </View>
  );
}

const taskMarks: Record<Exclude<TurnTaskState, "working" | "waiting">, { icon: LucideIcon; color: ThemeColor }> = {
  pending: { icon: CircleDashed, color: "cream-muted" },
  done: { icon: CircleCheck, color: "state-done" },
  failed: { icon: CircleX, color: "state-failed" },
  skipped: { icon: CircleMinus, color: "cream-muted" },
};

export type TurnTask = { id: string; title: string; state: TurnTaskState };

/** The agent's own list of what it has to do, with how far it is. */
export function TurnTasks({ head, tasks }: { head?: string; tasks: readonly TurnTask[] }) {
  const done = tasks.filter((task) => task.state === "done").length;
  return (
    <View className="gap-1">
      <View className="flex-row items-center justify-between gap-3">
        <Text tone="muted" className="min-w-0 flex-1">{head || "Tasks"}</Text>
        <Text size="meta" tone="muted" className="tabular-nums">{`${done} of ${tasks.length}`}</Text>
      </View>
      <ToolList>
        {tasks.map((task) => (
          <View key={task.id} accessible accessibilityLabel={`${task.title}, ${taskWords[task.state]}`} className="min-h-8 flex-row items-start gap-3 px-3 py-1.5">
            <View className="min-h-[22px] w-4 items-center justify-center">
              {task.state === "working" || task.state === "waiting" ? <StateMark state={task.state} /> : <Icon icon={taskMarks[task.state].icon} size="detail" color={taskMarks[task.state].color} />}
            </View>
            <Text tone={task.state === "done" || task.state === "skipped" ? "muted" : "default"} className={cn("min-w-0 flex-1", task.state === "skipped" && "line-through")}>{task.title}</Text>
          </View>
        ))}
      </ToolList>
    </View>
  );
}

export type TurnChange = { path: string; added?: number; removed?: number; onOpen?: () => void };

/** What a finished turn changed, one row per file. */
export function TurnChanges({ files, action }: { files: readonly TurnChange[]; action?: ReactNode }) {
  if (!files.length) return null;
  return (
    <View className="gap-1.5">
      <View className="min-h-8 flex-row items-center justify-between gap-3">
        <Text tone="muted">{files.length === 1 ? "1 file changed" : `${files.length} files changed`}</Text>
        {action}
      </View>
      <ToolList>
        {files.map((file) => (
          <Press
            key={file.path}
            scrolls
            disabled={!file.onOpen}
            accessibilityRole={file.onOpen ? "button" : "text"}
            accessibilityLabel={`${file.path}, ${file.added ?? 0} added, ${file.removed ?? 0} removed`}
            wash="bg-row-active"
            className="min-h-10 flex-row items-center gap-3 px-3 py-1.5"
            onPress={file.onOpen}
          >
            <Text oneLine ellipsizeMode="head" className="min-w-0 flex-1">{file.path}</Text>
            {file.added || file.removed ? <ChangeCount added={file.added ?? 0} removed={file.removed ?? 0} /> : null}
          </Press>
        ))}
      </ToolList>
    </View>
  );
}
