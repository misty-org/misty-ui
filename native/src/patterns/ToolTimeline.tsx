import { ChevronRight, CircleCheck, CircleDashed, CircleMinus, CircleX, type LucideIcon } from "lucide-react-native";
import { Children, useEffect, useState, type ReactNode } from "react";
import { ScrollView, View } from "react-native";
import Animated, { useAnimatedStyle, withTiming } from "react-native-reanimated";
import { taskWords, type TurnTaskState } from "../../../src/patterns/turn_task_words";
import { Press } from "../controls/Press";
import { ChangeCount } from "../display/ChangeCount";
import { StateMark } from "../display/StateMark";
import { Text, type TextTone } from "../display/Text";
import { Icon } from "../icons/Icon";
import { cn } from "../lib/class_names";
import { useLargeText } from "../lib/large_text";
import type { ThemeColor } from "../lib/theme";

export type { TurnTaskState };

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

/** Rows split by hairlines in one block with a hairline edge. */
export function ToolList({ children }: { children: ReactNode }) {
  return (
    <View className="overflow-hidden rounded-lg border-[0.5px] border-charcoal-border-strong">
      {Children.toArray(children).map((child, index) => (
        <View key={index} className={index > 0 ? "border-t-[0.5px] border-charcoal-border-strong" : undefined}>{child}</View>
      ))}
    </View>
  );
}

export type ToolRowState = "running" | "done" | "failed" | "waiting";
const rowTones: Record<ToolRowState, TextTone> = { running: "working", done: "muted", failed: "failed", waiting: "waiting" };
const spokenStates: Record<ToolRowState, string> = { running: "running", done: "", failed: "failed", waiting: "waiting for you" };

const fileName = (path: string) => path.split(/[\\/]/).filter(Boolean).pop() ?? path;

/** One step: what it did, what it acted on, and how it ended. With children it opens to show them. */
export function ToolRow({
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
  name: string;
  /** The step in the agent's own words. It takes the place of the name and the target. */
  said?: string;
  target?: string;
  /** The target is a file's path, so a closed row shows only the file's name. */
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
  const shown = path && !open ? fileName(target) : target;
  const opens = Boolean(children);
  const press = onPress ?? (opens ? () => setOpen(!open) : undefined);
  const spoken = [said || `${name} ${target}`.trim(), end !== spokenStates[state] && end, spokenStates[state], under].filter(Boolean).join(", ");
  const row = (
    <View className={cn("min-h-8 flex-row items-center gap-3 px-3 py-1.5", large && "flex-wrap")}>
      {said ? (
        <Text numberOfLines={open ? undefined : 1} tone={state === "done" ? "muted" : rowTones[state]} className="min-w-0 flex-1">{said}</Text>
      ) : (
        <>
          <Text tone={rowTones[state]} className={large ? undefined : "min-w-18"}>{name}</Text>
          <Text numberOfLines={open ? undefined : 1} ellipsizeMode={path ? "middle" : "tail"} className="min-w-0 flex-1">{shown}</Text>
        </>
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
      {under && !open ? <Text size="meta" tone="muted" numberOfLines={2} className="px-3 pb-2">{under}</Text> : null}
      {open ? <View className="gap-2 border-t-[0.5px] border-charcoal-border-strong bg-row-hover px-3 py-2.5">{children}</View> : null}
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
  waiting,
  since,
  tookText,
}: {
  phrase: string;
  /** It waits for the person. */
  waiting?: boolean;
  /** When the step it names began. */
  since?: number;
  tookText: (ms: number) => string;
}) {
  return (
    <View accessible accessibilityLiveRegion="polite" className="min-h-6 flex-row items-center gap-2">
      <StateMark state={waiting ? "waiting" : "working"} />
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
